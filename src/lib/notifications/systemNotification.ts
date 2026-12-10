import { NotificationSenderRole, NotificationType } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'

// Aviso del sistema a un inquilino o un administrador. Lo usan otras acciones del servidor tras validar a quien llama.
// Vive fuera de los archivos 'use server' para que el navegador no pueda invocarlo directamente.
export type SendSystemNotificationInput = {
  tenantId?: string
  adminId?: string | null
  body: string
  title?: string
  type?: NotificationType
  link?: string
}

export const sendSystemNotification = async (input: SendSystemNotificationInput) => {
  const trimmedBody = input.body?.trim()
  if (!trimmedBody) return { success: false, error: 'El mensaje está vacío' }

  try {
    const notificationsToCreate: Array<{ tenantId?: string | null; adminId?: string | null }> = []

    if (input.tenantId) {
      notificationsToCreate.push({ tenantId: input.tenantId, adminId: null })
    }
    if (input.adminId) {
      notificationsToCreate.push({ tenantId: null, adminId: input.adminId })
    }

    if (notificationsToCreate.length === 0) {
      return { success: false, error: 'Define un destinatario' }
    }

    const created = await Promise.all(
      notificationsToCreate.map((target) =>
        prisma.notification.create({
          data: {
            tenantId: target.tenantId ?? null,
            adminId: target.adminId ?? null,
            senderRole: NotificationSenderRole.SYSTEM,
            type: input.type ?? NotificationType.GENERAL,
            title: input.title?.trim() || null,
            body: trimmedBody,
            link: input.link?.trim() || null,
          },
          select: { id: true },
        })
      )
    )

    return { success: true, data: { notificationIds: created.map((item) => item.id) } }
  } catch (error) {
    console.error('Error en sendSystemNotification:', error)
    return { success: false, error: 'No se pudo enviar la notificación del sistema' }
  }
}
