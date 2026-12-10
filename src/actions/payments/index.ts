'use server'

import { revalidatePath } from 'next/cache'
import { NotificationSenderRole, NotificationType, PaymentMethod, PaymentStatus, Prisma } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'
import { auth } from '+/lib/auth'
import { getCurrentAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { startGatewayPayment } from '+/lib/payments/gatewayService'
import { paymentInclude, settlePayment } from '+/lib/payments/settlement'
import { isAllowedAttachmentUrl } from '+/lib/storage/attachmentLinks'
import { privateFolder } from '+/lib/storage/fileAccess'

// Solo pagos de propiedades que el administrador gestiona. Sin ser administrador no se devuelve nada.
export const getAdminPayments = async () => {
  const scope = await getCurrentAdminScope()
  if (!scope) return []

  return prisma.payment.findMany({
    where: { contract: { unit: { property: propertyAccessFilter(scope) } } },
    include: paymentInclude,
    orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
  })
}

export type AdminPaymentRow = Awaited<ReturnType<typeof getAdminPayments>>[0]

export const getAdminPaymentsAction = async () => {
  try {
    const payments = await getAdminPayments()
    return { success: true, data: payments }
  } catch (error) {
    console.error('Error fetching admin payments:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener pagos',
    }
  }
}

export const getPendingPaymentsCount = async () => {
  const scope = await getCurrentAdminScope()
  if (!scope) return 0

  return prisma.payment.count({
    where: {
      contract: { unit: { property: propertyAccessFilter(scope) } },
      status: {
        in: [PaymentStatus.PENDING, PaymentStatus.REPORTED, PaymentStatus.OVERDUE, PaymentStatus.PARTIAL],
      },
    },
  })
}

// Pierna 1 · Tenant reporta que pagó (sube comprobante) → status REPORTED.
export const reportPaymentAction = async (input: { paymentId: string; proofUrl?: string; notes?: string }) => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return { success: false, error: 'No autenticado' }

  try {
    const tenant = await prisma.tenant.findFirst({
      where: { userId },
      select: { id: true },
    })
    if (!tenant?.id) return { success: false, error: 'No se encontró inquilino' }

    // El pago debe pertenecer a un contrato del inquilino autenticado.
    const payment = await prisma.payment.findFirst({
      where: { id: input.paymentId, contract: { tenantId: tenant.id } },
      select: { id: true, status: true },
    })
    if (!payment) return { success: false, error: 'Pago no encontrado' }
    if (payment.status === PaymentStatus.PAID) {
      return { success: false, error: 'El pago ya está confirmado' }
    }

    const data: Prisma.PaymentUpdateInput = {
      status: PaymentStatus.REPORTED,
      reportedAt: new Date(),
    }
    const proofUrl = input.proofUrl?.trim()
    if (proofUrl) {
      if (!isAllowedAttachmentUrl(proofUrl, privateFolder.paymentProof(payment.id), { allowDataUrl: true })) {
        return { success: false, error: 'El comprobante no es válido. Súbelo de nuevo.' }
      }
      data.proofUrl = proofUrl
    }
    if (input.notes?.trim()) data.notes = input.notes.trim()

    const updated = await prisma.payment.update({
      where: { id: input.paymentId },
      data,
      include: paymentInclude,
    })

    // Notificar al admin del contrato que hay un pago reportado esperando confirmación.
    // Upsert por pago (id determinístico): re-reportar actualiza y reabre (readAt=null).
    const c = updated.contract
    if (c?.adminId) {
      const tenantName = `${c.tenant?.user?.name ?? ''} ${c.tenant?.user?.lastName ?? ''}`.trim() || 'El inquilino'
      const body = `${tenantName} reportó el pago de la unidad ${c.unit?.unitNumber ?? ''}. Espera tu confirmación.`
      const link = `/dashboard/admin/units/${c.unitId}?paymentId=${updated.id}`
      const notifData = {
        adminId: c.adminId,
        tenantId: tenant.id,
        unitId: c.unitId,
        senderRole: NotificationSenderRole.TENANT,
        type: NotificationType.REMINDER,
        title: 'Pago reportado',
        body,
        link,
        metadata: { paymentId: updated.id, proofUrl: updated.proofUrl ?? null },
      }
      await prisma.notification.upsert({
        where: { id: `payreport-${updated.id}` },
        update: { ...notifData, readAt: null },
        create: { id: `payreport-${updated.id}`, ...notifData },
      })
    }

    revalidatePath('/dashboard/tenant/units')
    revalidatePath('/dashboard/admin/payments')

    return { success: true, data: updated }
  } catch (error) {
    console.error('Error reporting payment:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al reportar pago',
    }
  }
}

// Pierna 1 · Properties revisa y confirma el pago reportado → status PAID.
export const confirmPaymentAction = async (input: {
  paymentId: string
  receiptNumber?: string
  reference?: string
  notes?: string
  transactionId?: string
}) => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return { success: false, error: 'No autenticado' }

  const scope = await getCurrentAdminScope()
  if (!scope) return { success: false, error: 'Solo un administrador puede confirmar pagos' }

  try {
    // El pago debe pertenecer a una propiedad que el administrador gestiona.
    const payment = await prisma.payment.findFirst({
      where: { id: input.paymentId, contract: { unit: { property: propertyAccessFilter(scope) } } },
      select: { id: true, status: true },
    })
    if (!payment) return { success: false, error: 'Pago no encontrado' }
    if (payment.status === PaymentStatus.PAID) return { success: false, error: 'El pago ya está confirmado' }

    const updated = await settlePayment(payment.id, {
      confirmedById: userId,
      receiptNumber: input.receiptNumber,
      reference: input.reference,
      transactionId: input.transactionId,
      notes: input.notes,
    })

    revalidatePath('/dashboard/admin/payments')
    revalidatePath('/dashboard/tenant/units')

    return { success: true, data: updated }
  } catch (error) {
    console.error('Error confirming payment:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al confirmar pago',
    }
  }
}

// El inquilino paga una cuota en línea con la pasarela configurada (simulada por defecto).
export const payOnlineAction = async (input: { paymentId: string; method: PaymentMethod }) => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return { success: false as const, error: 'No autenticado' }

  try {
    const result = await startGatewayPayment({
      paymentId: input.paymentId,
      tenantUserId: userId,
      method: input.method,
      returnUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/dashboard/tenant/units`,
    })

    revalidatePath('/dashboard/tenant/units')
    revalidatePath('/dashboard/admin/payments')

    return result
  } catch (error) {
    console.error('Error paying online:', error)
    return { success: false as const, error: error instanceof Error ? error.message : 'Error al procesar el pago' }
  }
}
