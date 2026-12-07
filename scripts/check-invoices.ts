/**
 * Chequeo de facturas de punta a punta: borrador, emisión con consecutivo, factura electrónica simulada,
 * pago que cierra la factura, anulación, nota crédito y consecutivos sin repetirse.
 * Crea datos temporales sobre un contrato existente y los elimina al terminar.
 *
 * Correr:  pnpm db:check:invoices
 */
import { prisma } from '+/lib/prisma'
import { PaymentMethod, PaymentStatus, PaymentType } from '+/generated/prisma/client'
import { createCreditNote, createInvoiceDraft, createInvoiceFromPayment, issueInvoice, voidInvoice } from '+/lib/invoices/service'
import { settlePayment } from '+/lib/payments/settlement'

let pass = 0
let fail = 0
const check = (label: string, ok: boolean, detail = '') => {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`)
  ok ? pass++ : fail++
}

const fails = async (action: () => Promise<unknown>) => {
  try {
    await action()
    return false
  } catch {
    return true
  }
}

async function main() {
  const contract = await prisma.contract.findFirst({ select: { id: true } })
  if (!contract) throw new Error('No hay contratos en la base')

  const invoiceIds: string[] = []
  const paymentIds: string[] = []
  const counterBefore = await prisma.invoiceCounter.findMany()

  try {
    console.log('\n🧾 Facturas\n')

    // 1. Borrador manual con impuestos
    const draft = await createInvoiceDraft({
      contractId: contract.id,
      lines: [
        { description: 'Canon local comercial', unitPrice: 1_000_000, taxRate: 19 },
        { description: 'Administración', quantity: 2, unitPrice: 50_000 },
      ],
    })
    invoiceIds.push(draft.id)
    check('Borrador calcula subtotal, impuesto y total', draft.subtotal === 1_100_000 && draft.taxTotal === 190_000 && draft.total === 1_290_000, `${draft.subtotal} / ${draft.taxTotal} / ${draft.total}`)
    check('Borrador no tiene número', draft.number === null && draft.status === 'DRAFT')
    check('No se crea factura sin líneas', await fails(() => createInvoiceDraft({ contractId: contract.id, lines: [] })))
    check('No se crea línea con valor cero', await fails(() => createInvoiceDraft({ contractId: contract.id, lines: [{ description: 'x', unitPrice: 0 }] })))

    // 2. Emisión
    const issued = await issueInvoice(draft.id)
    check('Emitir asigna número FAC-######', /^FAC-\d{6}$/.test(issued.number ?? ''), issued.number ?? '')
    check('Emitir deja estado ISSUED', issued.status === 'ISSUED' && !!issued.issueDate)
    check('Factura electrónica aceptada con CUFE', issued.electronicStatus === 'ACCEPTED' && (issued.cufe?.length ?? 0) > 40)
    check('No se emite dos veces', await fails(() => issueInvoice(draft.id)))

    // 3. Consecutivo
    const second = await createInvoiceDraft({ contractId: contract.id, lines: [{ description: 'Otro concepto', unitPrice: 500_000 }] })
    invoiceIds.push(second.id)
    const secondIssued = await issueInvoice(second.id)
    check('El consecutivo avanza de a uno', (secondIssued.sequence ?? 0) === (issued.sequence ?? 0) + 1, `${issued.number} → ${secondIssued.number}`)

    // 4. Desde un pago y cierre por pago
    const payment = await prisma.payment.create({
      data: { contractId: contract.id, amount: 800_000, dueDate: new Date(), paymentType: PaymentType.CANON, status: PaymentStatus.PENDING },
      select: { id: true },
    })
    paymentIds.push(payment.id)
    const fromPayment = await createInvoiceFromPayment(payment.id)
    invoiceIds.push(fromPayment.id)
    check('Factura desde pago toma monto y concepto', fromPayment.total === 800_000 && fromPayment.lines[0]?.description === 'Canon de arrendamiento')
    check('Un pago no tiene dos facturas vigentes', await fails(() => createInvoiceFromPayment(payment.id)))
    await issueInvoice(fromPayment.id)
    await settlePayment(payment.id, { method: PaymentMethod.PSE, transactionId: 'check-invoices' })
    const afterPayment = await prisma.invoice.findUniqueOrThrow({ where: { id: fromPayment.id } })
    check('Confirmar el pago deja la factura PAID', afterPayment.status === 'PAID' && !!afterPayment.paidDate)

    // 5. Anulación
    check('Una factura pagada no se anula', await fails(() => voidInvoice(fromPayment.id, 'error')))
    check('La anulación exige motivo', await fails(() => voidInvoice(second.id, ' ')))
    const voided = await voidInvoice(second.id, 'Cliente equivocado')
    check('Anular deja VOID con motivo', voided.status === 'VOID' && voided.voidReason === 'Cliente equivocado')
    check('Una anulada no se anula de nuevo', await fails(() => voidInvoice(second.id, 'otra vez')))

    // 6. Nota crédito
    const note = await createCreditNote(fromPayment.id, 'Devolución acordada')
    invoiceIds.push(note.id)
    check('Nota crédito sale con número NC-######', /^NC-\d{6}$/.test(note.number ?? ''), note.number ?? '')
    check('Nota crédito referencia la factura y copia el total', note.relatedInvoiceId === fromPayment.id && note.total === 800_000 && note.kind === 'CREDIT_NOTE')
    check('No hay segunda nota crédito sobre la misma factura', await fails(() => createCreditNote(fromPayment.id, 'otra')))
    check('No se emite nota crédito sobre una anulada', await fails(() => createCreditNote(second.id, 'x')))

    // 7. Rechazo electrónico (total terminado en 13)
    const rejected = await createInvoiceDraft({ contractId: contract.id, lines: [{ description: 'Caso de rechazo', unitPrice: 1_013 }] })
    invoiceIds.push(rejected.id)
    const rejectedIssued = await issueInvoice(rejected.id)
    check('Rechazo electrónico queda registrado', rejectedIssued.electronicStatus === 'REJECTED' && !!rejectedIssued.electronicError)
  } finally {
    await prisma.invoice.deleteMany({ where: { id: { in: invoiceIds } } })
    await prisma.payment.deleteMany({ where: { id: { in: paymentIds } } })
    // El consecutivo vuelve a su valor anterior para no ensuciar la base de pruebas.
    await prisma.invoiceCounter.deleteMany()
    if (counterBefore.length) await prisma.invoiceCounter.createMany({ data: counterBefore })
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
