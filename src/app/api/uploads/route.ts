import { NextResponse } from 'next/server'

import { auth } from '+/lib/auth'
import { getCurrentAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { prisma } from '+/lib/prisma'
import { saveMedia, type Visibility } from '+/lib/storage/mediaService'

export const dynamic = 'force-dynamic'

// Sube un archivo. Los medios de propiedades y unidades son públicos y solo los sube un administrador
// que gestiona esa propiedad. Los comprobantes de pago son privados y los sube cualquier usuario autenticado.
export async function POST(request: Request) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 })

  const propertyId = (form.get('propertyId') as string | null) || undefined
  const unitId = (form.get('unitId') as string | null) || undefined
  const caption = (form.get('caption') as string | null) || undefined
  let visibility: Visibility = 'private'
  let ownerPropertyId = propertyId

  if (propertyId || unitId) {
    const scope = await getCurrentAdminScope()
    if (!scope) return NextResponse.json({ error: 'Solo un administrador sube medios de propiedades' }, { status: 403 })

    const unit = unitId ? await prisma.unit.findFirst({ where: { id: unitId, property: propertyAccessFilter(scope) }, select: { propertyId: true } }) : null
    const property = !unitId && propertyId ? await prisma.property.findFirst({ where: { id: propertyId, ...propertyAccessFilter(scope) }, select: { id: true } }) : null
    if (!unit && !property) return NextResponse.json({ error: 'Propiedad o unidad no encontrada' }, { status: 404 })

    visibility = 'public'
    ownerPropertyId = unit ? undefined : propertyId
  }

  const result = await saveMedia({
    body: Buffer.from(await file.arrayBuffer()),
    contentType: file.type,
    visibility,
    uploadedById: userId,
    propertyId: ownerPropertyId,
    unitId,
    caption,
  })
  if (!result.success) return NextResponse.json({ error: result.error }, { status: 400 })

  return NextResponse.json({ id: result.id, key: result.key, url: result.url }, { status: 201 })
}
