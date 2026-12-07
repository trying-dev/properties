import { GatewayTransactionStatus, PaymentMethod, PaymentStatus } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'
import { getPaymentGateway, type GatewayEvent, type GatewayOutcome } from '+/lib/payments/gateway'
import { settlePayment } from '+/lib/payments/settlement'

const onlineMethods: PaymentMethod[] = [PaymentMethod.CREDIT_CARD, PaymentMethod.DEBIT_CARD, PaymentMethod.PSE, PaymentMethod.DIGITAL_WALLET]

const statusByOutcome: Record<GatewayOutcome, GatewayTransactionStatus> = {
  APPROVED: GatewayTransactionStatus.APPROVED,
  DECLINED: GatewayTransactionStatus.DECLINED,
  PENDING: GatewayTransactionStatus.PENDING,
  EXPIRED: GatewayTransactionStatus.EXPIRED,
}

export type GatewayEventResult = 'applied' | 'duplicate' | 'ignored' | 'amount-mismatch' | 'unknown-transaction'

// Aplica el resultado de una pasarela. Es idempotente, un evento repetido no vuelve a cobrar ni a notificar.
export const applyGatewayEvent = async (event: GatewayEvent): Promise<GatewayEventResult> => {
  const transaction = await prisma.paymentTransaction.findUnique({
    where: { providerReference: event.providerReference },
    include: { payment: { select: { id: true, status: true } } },
  })
  if (!transaction) return 'unknown-transaction'
  if (transaction.lastEventId === event.eventId) return 'duplicate'

  // Una transacción ya resuelta no cambia con eventos tardíos.
  if (transaction.status !== GatewayTransactionStatus.PENDING) return 'ignored'

  if (event.status === 'APPROVED' && Math.round(event.amount) !== Math.round(transaction.amount)) {
    await prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: { status: GatewayTransactionStatus.ERROR, failureReason: 'El monto aprobado no coincide', lastEventId: event.eventId, processedAt: new Date() },
    })
    return 'amount-mismatch'
  }

  await prisma.paymentTransaction.update({
    where: { id: transaction.id },
    data: {
      status: statusByOutcome[event.status],
      failureReason: event.failureReason ?? null,
      lastEventId: event.eventId,
      processedAt: event.status === 'PENDING' ? null : new Date(),
    },
  })

  if (event.status === 'APPROVED' && transaction.payment.status !== PaymentStatus.PAID) {
    await settlePayment(transaction.paymentId, { method: transaction.method, transactionId: transaction.providerReference })
  }

  return 'applied'
}

type StartGatewayPaymentInput = {
  paymentId: string
  tenantUserId: string
  method: PaymentMethod
  returnUrl: string
  simulatedOutcome?: GatewayOutcome
}

export type StartGatewayPaymentResult =
  | { success: true; transactionId: string; status: GatewayTransactionStatus; checkoutUrl: string | null }
  | { success: false; error: string }

// El inquilino inicia el pago en línea de una de sus cuotas.
export const startGatewayPayment = async (input: StartGatewayPaymentInput): Promise<StartGatewayPaymentResult> => {
  if (!onlineMethods.includes(input.method)) return { success: false, error: 'Método de pago no disponible en línea' }

  const payment = await prisma.payment.findFirst({
    where: { id: input.paymentId, contract: { tenant: { userId: input.tenantUserId } } },
    select: { id: true, amount: true, status: true, paymentType: true, lateFeeAmount: true, lateFeeApplied: true },
  })
  if (!payment) return { success: false, error: 'Pago no encontrado' }
  if (payment.status === PaymentStatus.PAID) return { success: false, error: 'El pago ya está confirmado' }
  if (payment.status === PaymentStatus.CANCELLED) return { success: false, error: 'El pago está cancelado' }

  const pending = await prisma.paymentTransaction.findFirst({
    where: { paymentId: payment.id, status: GatewayTransactionStatus.PENDING, expiresAt: { gt: new Date() } },
    select: { id: true, status: true, checkoutUrl: true },
  })
  if (pending) return { success: true, transactionId: pending.id, status: pending.status, checkoutUrl: pending.checkoutUrl }

  const amount = payment.amount + (payment.lateFeeApplied ? (payment.lateFeeAmount ?? 0) : 0)
  const gateway = getPaymentGateway()
  const created = await gateway.createTransaction({
    reference: payment.id,
    amount,
    method: input.method,
    description: `Pago ${payment.paymentType} ${payment.id}`,
    returnUrl: input.returnUrl,
    simulatedOutcome: input.simulatedOutcome,
  })

  const transaction = await prisma.paymentTransaction.create({
    data: {
      paymentId: payment.id,
      provider: gateway.name,
      providerReference: created.providerReference,
      method: input.method,
      amount,
      status: GatewayTransactionStatus.PENDING,
      checkoutUrl: created.checkoutUrl,
      expiresAt: created.expiresAt,
    },
  })

  // Los resultados inmediatos se aplican de una vez. El pendiente espera el webhook.
  if (created.status !== 'PENDING') {
    await applyGatewayEvent({
      eventId: `immediate-${transaction.id}`,
      providerReference: created.providerReference,
      status: created.status,
      amount,
      failureReason: created.failureReason,
    })
  }

  const finalTransaction = await prisma.paymentTransaction.findUniqueOrThrow({ where: { id: transaction.id } })
  return { success: true, transactionId: finalTransaction.id, status: finalTransaction.status, checkoutUrl: finalTransaction.checkoutUrl }
}
