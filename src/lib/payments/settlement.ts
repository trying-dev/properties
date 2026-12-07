import { NotificationSenderRole, NotificationType, PaymentMethod, PaymentStatus } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'
import { markInvoicesPaidForPayment } from '+/lib/invoices/service'

export const paymentInclude = {
  contract: {
    include: {
      unit: { include: { property: true } },
      tenant: { include: { user: true } },
    },
  },
}

type SettlementDetails = {
  confirmedById?: string | null
  method?: PaymentMethod
  receiptNumber?: string
  reference?: string
  transactionId?: string
  notes?: string
}

// Marca un pago como PAID, cierra la notificación del reporte y avisa al inquilino.
// Lo usan la confirmación manual del administrador y la confirmación automática de la pasarela.
export const settlePayment = async (paymentId: string, details: SettlementDetails = {}) => {
  const now = new Date()
  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: PaymentStatus.PAID,
      paidDate: now,
      confirmedAt: now,
      confirmedById: details.confirmedById ?? null,
      ...(details.method && { paymentMethod: details.method }),
      ...(details.receiptNumber?.trim() && { receiptNumber: details.receiptNumber.trim() }),
      ...(details.reference?.trim() && { reference: details.reference.trim() }),
      ...(details.transactionId?.trim() && { transactionId: details.transactionId.trim() }),
      ...(details.notes?.trim() && { notes: details.notes.trim() }),
    },
    include: paymentInclude,
  })

  await markInvoicesPaidForPayment(updated.id, now)
  await prisma.notification.deleteMany({ where: { id: `payreport-${updated.id}` } })

  const contract = updated.contract
  if (contract?.tenantId) {
    await prisma.notification.create({
      data: {
        tenantId: contract.tenantId,
        adminId: contract.adminId,
        unitId: contract.unitId,
        senderRole: NotificationSenderRole.ADMIN,
        type: NotificationType.GENERAL,
        title: 'Pago confirmado',
        body: `Tu pago de la unidad ${contract.unit?.unitNumber ?? ''} fue confirmado.`,
        link: '/dashboard/tenant/units',
        metadata: { paymentId: updated.id },
      },
    })
  }

  return updated
}
