'use server'

import { getCurrentAdminScope } from '+/lib/adminScope'
import { scanExpirations, type ExpirationItem } from '+/lib/alerts/expirations'

export type { ExpirationItem } from '+/lib/alerts/expirations'

// Vencimientos próximos de las propiedades al alcance del administrador. El super administrador ve todas.
// Derivado (no escribe notificaciones; eso lo hace el cron).
export const getUpcomingExpirations = async (windowDays = 30): Promise<ExpirationItem[]> => {
  const scope = await getCurrentAdminScope()
  if (!scope) return []

  const all = await scanExpirations(new Date(), windowDays)
  return scope.isSuperAdmin ? all : all.filter((item) => item.adminIds.includes(scope.adminId))
}
