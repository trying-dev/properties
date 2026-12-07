/**
 * Chequeo de la pasarela de pagos simulada: aprobado, rechazado, pendiente, expirado,
 * webhook con firma válida e inválida, evento duplicado, monto distinto y evento tardío.
 * Crea pagos temporales sobre un contrato existente y los elimina al terminar.
 *
 * Correr:  pnpm db:check:payments
 */
import { prisma } from '+/lib/prisma'
import { PaymentMethod, PaymentStatus, PaymentType } from '+/generated/prisma/client'
import { getPaymentGateway } from '+/lib/payments/gateway'
import { signSimulatedPayload } from '+/lib/payments/gateway/simulated'
import { applyGatewayEvent, startGatewayPayment } from '+/lib/payments/gatewayService'

let pass = 0
let fail = 0
const check = (label: string, ok: boolean, detail = '') => {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`)
  ok ? pass++ : fail++
}

async function main() {
  const contract = await prisma.contract.findFirst({ select: { id: true, tenant: { select: { userId: true } } } })
  if (!contract) throw new Error('No hay contratos con inquilino en la base')
  const tenantUserId = contract.tenant.userId
  const returnUrl = 'http://localhost:3000/dashboard/tenant/units'

  const created: string[] = []
  const newPayment = async (amount: number) => {
    const payment = await prisma.payment.create({
      data: { contractId: contract.id, amount, dueDate: new Date(), paymentType: PaymentType.CANON, status: PaymentStatus.PENDING },
      select: { id: true },
    })
    created.push(payment.id)
    return payment.id
  }
  const statusOf = async (id: string) => (await prisma.payment.findUniqueOrThrow({ where: { id }, select: { status: true } })).status

  try {
    console.log('\n💳 Pasarela de pagos simulada\n')

    // 1. Resultados inmediatos según el monto
    const approved = await newPayment(1_000_000)
    let result = await startGatewayPayment({ paymentId: approved, tenantUserId, method: PaymentMethod.PSE, returnUrl })
    check('Aprobado marca el pago PAID', result.success && result.status === 'APPROVED' && (await statusOf(approved)) === PaymentStatus.PAID)
    const paid = await prisma.payment.findUniqueOrThrow({ where: { id: approved }, select: { paymentMethod: true, transactionId: true, confirmedAt: true } })
    check('Aprobado guarda método, transacción y confirmación', paid.paymentMethod === PaymentMethod.PSE && !!paid.transactionId && !!paid.confirmedAt)

    const declined = await newPayment(1_000_013)
    result = await startGatewayPayment({ paymentId: declined, tenantUserId, method: PaymentMethod.CREDIT_CARD, returnUrl })
    check('Rechazado deja el pago PENDING', result.success && result.status === 'DECLINED' && (await statusOf(declined)) === PaymentStatus.PENDING)

    const expired = await newPayment(1_000_019)
    result = await startGatewayPayment({ paymentId: expired, tenantUserId, method: PaymentMethod.DEBIT_CARD, returnUrl })
    check('Expirado deja el pago PENDING', result.success && result.status === 'EXPIRED' && (await statusOf(expired)) === PaymentStatus.PENDING)

    // 2. Pendiente y webhook
    const pending = await newPayment(1_000_017)
    result = await startGatewayPayment({ paymentId: pending, tenantUserId, method: PaymentMethod.PSE, returnUrl })
    check('Pendiente espera el webhook', result.success && result.status === 'PENDING' && (await statusOf(pending)) === PaymentStatus.PENDING)
    const again = await startGatewayPayment({ paymentId: pending, tenantUserId, method: PaymentMethod.PSE, returnUrl })
    check('Un segundo intento reutiliza la transacción pendiente', result.success && again.success && again.transactionId === result.transactionId)

    const transaction = await prisma.paymentTransaction.findFirstOrThrow({ where: { paymentId: pending }, select: { providerReference: true } })
    const rawBody = JSON.stringify({ eventId: 'evt-1', providerReference: transaction.providerReference, status: 'APPROVED', amount: 1_000_017 })
    const gateway = getPaymentGateway()

    check('Firma inválida se rechaza', gateway.parseWebhook(rawBody, 'firma-falsa') === null)
    check('Sin firma se rechaza', gateway.parseWebhook(rawBody, null) === null)

    const event = gateway.parseWebhook(rawBody, signSimulatedPayload(rawBody))
    check('Firma válida produce el evento', event?.eventId === 'evt-1')
    check('Webhook aprobado marca el pago PAID', !!event && (await applyGatewayEvent(event)) === 'applied' && (await statusOf(pending)) === PaymentStatus.PAID)
    check('Webhook repetido es duplicado', !!event && (await applyGatewayEvent(event)) === 'duplicate')

    const notifications = await prisma.notification.count({ where: { metadata: { path: '$.paymentId', equals: pending } } }).catch(() => -1)
    if (notifications >= 0) check('Una sola notificación de pago confirmado', notifications === 1, `${notifications}`)

    // 3. Monto distinto y evento tardío
    const mismatch = await newPayment(2_000_000)
    await startGatewayPayment({ paymentId: mismatch, tenantUserId, method: PaymentMethod.PSE, returnUrl, simulatedOutcome: 'PENDING' })
    const mismatchTx = await prisma.paymentTransaction.findFirstOrThrow({ where: { paymentId: mismatch }, select: { providerReference: true } })
    const mismatchResult = await applyGatewayEvent({ eventId: 'evt-2', providerReference: mismatchTx.providerReference, status: 'APPROVED', amount: 1 })
    check('Monto distinto no cobra', mismatchResult === 'amount-mismatch' && (await statusOf(mismatch)) === PaymentStatus.PENDING)
    const late = await applyGatewayEvent({ eventId: 'evt-3', providerReference: mismatchTx.providerReference, status: 'APPROVED', amount: 2_000_000 })
    check('Evento tardío sobre una transacción cerrada se ignora', late === 'ignored' && (await statusOf(mismatch)) === PaymentStatus.PENDING)

    // 4. Reglas de propiedad y estado
    const foreign = await startGatewayPayment({ paymentId: approved, tenantUserId: 'otro-usuario', method: PaymentMethod.PSE, returnUrl })
    check('Otro usuario no puede pagar la cuota', !foreign.success)
    const paidAgain = await startGatewayPayment({ paymentId: approved, tenantUserId, method: PaymentMethod.PSE, returnUrl })
    check('Un pago ya confirmado no se vuelve a cobrar', !paidAgain.success)
    const cash = await startGatewayPayment({ paymentId: declined, tenantUserId, method: PaymentMethod.CASH, returnUrl })
    check('El efectivo no se procesa en línea', !cash.success)
    check('Transacción desconocida se reporta', (await applyGatewayEvent({ eventId: 'x', providerReference: 'no-existe', status: 'APPROVED', amount: 1 })) === 'unknown-transaction')
  } finally {
    await prisma.payment.deleteMany({ where: { id: { in: created } } })
  }

  console.log(`\n${fail === 0 ? '🎉' : '⚠️'} ${pass} correctas, ${fail} con fallas\n`)
  await prisma.$disconnect()
  process.exit(fail === 0 ? 0 : 1)
}

main().catch(async (error) => {
  console.error(error)
  await prisma.$disconnect()
  process.exit(1)
})
