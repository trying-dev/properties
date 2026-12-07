import { auth } from '+/lib/auth'
import { getCurrentAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { prisma } from '+/lib/prisma'

export const notAuthorizedResult = { success: false as const, error: 'No autorizado' }

// Administrador autenticado. Devuelve null si quien llama no lo es.
export const requireAdmin = () => getCurrentAdminScope()

export const sessionUserId = async () => (await auth())?.user?.id ?? null

// Un administrador accede a cualquier inquilino. Un inquilino solo a sí mismo.
export const canAccessTenant = async (tenantId: string) => {
  if (!tenantId) return false
  if (await getCurrentAdminScope()) return true
  const userId = await sessionUserId()
  if (!userId) return false
  return !!(await prisma.tenant.findFirst({ where: { id: tenantId, userId }, select: { id: true } }))
}

// Un administrador accede a cualquier solicitud. Un inquilino solo a las suyas.
export const canAccessProcess = async (processId: string) => {
  if (!processId) return false
  if (await getCurrentAdminScope()) return true
  const userId = await sessionUserId()
  if (!userId) return false
  return !!(await prisma.process.findFirst({ where: { id: processId, tenant: { userId } }, select: { id: true } }))
}

// Un administrador gestiona la unidad si administra su propiedad.
export const canManageUnit = async (unitId: string) => {
  const scope = await getCurrentAdminScope()
  if (!scope || !unitId) return false
  return !!(await prisma.unit.findFirst({ where: { id: unitId, property: propertyAccessFilter(scope) }, select: { id: true } }))
}
