import { getAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { prisma } from '+/lib/prisma'

// Carpetas privadas por propósito. El segundo segmento de la clave dice a qué registro pertenece el archivo.
export const privateFolder = {
  paymentProof: (paymentId: string) => `payments/${paymentId}`,
  propertyDocument: (propertyId: string) => `documents/${propertyId}`,
}

const adminManagesProperty = async (userId: string, propertyId: string) => {
  const scope = await getAdminScope(userId)
  if (!scope) return false
  return !!(await prisma.property.findFirst({ where: { id: propertyId, ...propertyAccessFilter(scope) }, select: { id: true } }))
}

// Un comprobante lo leen el inquilino del contrato y quien administra la propiedad.
const canReadPaymentProof = async (userId: string, paymentId: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: { contract: { select: { tenant: { select: { userId: true } }, unit: { select: { propertyId: true } } } } },
  })
  if (!payment?.contract) return false
  if (payment.contract.tenant?.userId === userId) return true
  return adminManagesProperty(userId, payment.contract.unit.propertyId)
}

// Un documento legal lo leen quien administra la propiedad y sus dueños activos.
const canReadPropertyDocument = async (userId: string, propertyId: string) => {
  if (await adminManagesProperty(userId, propertyId)) return true
  return !!(await prisma.propertyOwner.findFirst({ where: { propertyId, active: true, owner: { userId } }, select: { id: true } }))
}

// Archivos privados sin carpeta de propósito. Los lee quien los subió o un super administrador.
const canReadUploadedFile = async (userId: string, key: string) => {
  const asset = await prisma.mediaAsset.findUnique({ where: { key }, select: { uploadedById: true } })
  if (asset?.uploadedById === userId) return true
  return (await getAdminScope(userId))?.isSuperAdmin ?? false
}

export const canReadPrivateFile = async (userId: string, key: string) => {
  const [visibility, folder, recordId] = key.split('/')
  if (visibility !== 'private') return false
  if (folder === 'payments' && recordId) return canReadPaymentProof(userId, recordId)
  if (folder === 'documents' && recordId) return canReadPropertyDocument(userId, recordId)
  return canReadUploadedFile(userId, key)
}
