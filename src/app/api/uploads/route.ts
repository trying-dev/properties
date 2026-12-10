import { NextResponse } from 'next/server'

import { auth } from '+/lib/auth'
import { getCurrentAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { prisma } from '+/lib/prisma'
import { privateFolder } from '+/lib/storage/fileAccess'
import { saveMedia, type Visibility } from '+/lib/storage/mediaService'

export const dynamic = 'force-dynamic'

type UploadTarget = { visibility: Visibility; propertyId?: string; unitId?: string; folder?: string } | { error: string; status: number }

const field = (form: FormData, name: string) => (form.get(name) as string | null) || undefined

// Comprobante de pago. Solo lo sube el inquilino del contrato y queda en la carpeta privada del pago.
const paymentProofTarget = async (userId: string, paymentId?: string): Promise<UploadTarget> => {
  if (!paymentId) return { error: 'Falta el pago', status: 400 }
  const payment = await prisma.payment.findFirst({ where: { id: paymentId, contract: { tenant: { userId } } }, select: { id: true } })
  if (!payment) return { error: 'Pago no encontrado', status: 404 }
  return { visibility: 'private', folder: privateFolder.paymentProof(payment.id) }
}

// Documento legal del inmueble. Lo sube quien administra la propiedad y queda fuera de la galería pública.
const propertyDocumentTarget = async (propertyId?: string): Promise<UploadTarget> => {
  if (!propertyId) return { error: 'Falta la propiedad', status: 400 }
  const scope = await getCurrentAdminScope()
  if (!scope) return { error: 'Solo un administrador sube documentos', status: 403 }
  const property = await prisma.property.findFirst({ where: { id: propertyId, ...propertyAccessFilter(scope) }, select: { id: true } })
  if (!property) return { error: 'Propiedad no encontrada', status: 404 }
  return { visibility: 'private', folder: privateFolder.propertyDocument(property.id) }
}

// Fotos y videos de una propiedad o unidad. Son públicos y los sube quien administra la propiedad.
const galleryTarget = async (propertyId?: string, unitId?: string): Promise<UploadTarget> => {
  const scope = await getCurrentAdminScope()
  if (!scope) return { error: 'Solo un administrador sube medios de propiedades', status: 403 }

  const unit = unitId ? await prisma.unit.findFirst({ where: { id: unitId, property: propertyAccessFilter(scope) }, select: { id: true } }) : null
  const property = !unitId && propertyId ? await prisma.property.findFirst({ where: { id: propertyId, ...propertyAccessFilter(scope) }, select: { id: true } }) : null
  if (!unit && !property) return { error: 'Propiedad o unidad no encontrada', status: 404 }

  return unit ? { visibility: 'public', unitId: unit.id } : { visibility: 'public', propertyId }
}

const resolveTarget = (purpose: string | undefined, userId: string, form: FormData): Promise<UploadTarget> | UploadTarget => {
  const propertyId = field(form, 'propertyId')
  const unitId = field(form, 'unitId')
  if (purpose === 'payment-proof') return paymentProofTarget(userId, field(form, 'paymentId'))
  if (purpose === 'property-document') return propertyDocumentTarget(propertyId)
  if (propertyId || unitId) return galleryTarget(propertyId, unitId)
  return { visibility: 'private' }
}

// Sube un archivo y devuelve la URL con la que se sirve.
export async function POST(request: Request) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 })

  const target = await resolveTarget(field(form, 'purpose'), userId, form)
  if ('error' in target) return NextResponse.json({ error: target.error }, { status: target.status })

  const result = await saveMedia({
    body: Buffer.from(await file.arrayBuffer()),
    contentType: file.type,
    visibility: target.visibility,
    uploadedById: userId,
    propertyId: target.propertyId,
    unitId: target.unitId,
    folder: target.folder,
    caption: field(form, 'caption'),
  })
  if (!result.success) return NextResponse.json({ error: result.error }, { status: 400 })

  return NextResponse.json({ id: result.id, key: result.key, url: result.url }, { status: 201 })
}
