import type { ContractStatus } from '+/generated/prisma/client'

// Nombre en español de cada estado del contrato, para administrador e inquilino.
export const contractStatusLabel: Record<ContractStatus, string> = {
  INITIATED: 'Iniciado',
  UNDER_REVIEW: 'En revisión',
  DOCUMENTATION: 'Documentación',
  APPROVED: 'Aprobado',
  DRAFT: 'Borrador',
  PENDING: 'Pendiente',
  ACTIVE: 'Activo',
  EXPIRED: 'Vencido',
  RENEWED: 'Renovado',
  TERMINATED: 'Terminado',
  CANCELLED: 'Cancelado',
  REJECTED: 'Rechazado',
}
