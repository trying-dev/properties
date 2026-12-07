import { ElectronicInvoiceStatus, InvoiceKind, InvoiceStatus, PaymentStatus, Prisma } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'
import { getElectronicInvoiceProvider } from '+/lib/invoices/electronic'

export type InvoiceLineInput = { description: string; quantity?: number; unitPrice: number; taxRate?: number }

export type CreateInvoiceInput = {
  contractId: string
  paymentId?: string
  lines: InvoiceLineInput[]
  dueDate?: Date
  notes?: string
}

const invoicePrefix = { [InvoiceKind.INVOICE]: 'FAC', [InvoiceKind.CREDIT_NOTE]: 'NC' } as const

const round2 = (value: number) => Math.round(value * 100) / 100

export const computeInvoiceTotals = (lines: InvoiceLineInput[]) => {
  const computed = lines.map((line) => {
    const quantity = line.quantity ?? 1
    const taxRate = line.taxRate ?? 0
    const base = round2(quantity * line.unitPrice)
    return { description: line.description, quantity, unitPrice: line.unitPrice, taxRate, base, tax: round2((base * taxRate) / 100) }
  })
  const subtotal = round2(computed.reduce((sum, line) => sum + line.base, 0))
  const taxTotal = round2(computed.reduce((sum, line) => sum + line.tax, 0))
  return { computed, subtotal, taxTotal, total: round2(subtotal + taxTotal) }
}

export const createInvoiceDraft = async (input: CreateInvoiceInput) => {
  if (input.lines.length === 0) throw new Error('La factura necesita al menos una línea')
  if (input.lines.some((line) => !line.description.trim() || line.unitPrice <= 0)) throw new Error('Cada línea necesita descripción y un valor mayor a cero')

  const { computed, subtotal, taxTotal, total } = computeInvoiceTotals(input.lines)
  return prisma.invoice.create({
    data: {
      contractId: input.contractId,
      paymentId: input.paymentId,
      dueDate: input.dueDate,
      notes: input.notes,
      subtotal,
      taxTotal,
      total,
      lines: { create: computed.map((line) => ({ description: line.description, quantity: line.quantity, unitPrice: line.unitPrice, taxRate: line.taxRate, total: round2(line.base + line.tax) })) },
    },
    include: { lines: true },
  })
}

const paymentTypeLabel: Record<string, string> = {
  CANON: 'Canon de arrendamiento',
  RENT: 'Canon de arrendamiento',
  DEPOSIT: 'Depósito',
  UTILITIES: 'Servicios públicos',
  MAINTENANCE: 'Mantenimiento',
  REPAIR: 'Reparación',
  LATE_FEE: 'Recargo por mora',
  OTHER: 'Otros conceptos',
}

export const createInvoiceFromPayment = async (paymentId: string, taxRate = 0) => {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: { id: true, contractId: true, amount: true, dueDate: true, paymentType: true, invoices: { where: { kind: InvoiceKind.INVOICE, status: { not: InvoiceStatus.VOID } }, select: { id: true } } },
  })
  if (!payment) throw new Error('Pago no encontrado')
  if (payment.invoices.length > 0) throw new Error('El pago ya tiene una factura vigente')

  return createInvoiceDraft({
    contractId: payment.contractId,
    paymentId: payment.id,
    dueDate: payment.dueDate,
    lines: [{ description: paymentTypeLabel[payment.paymentType] ?? 'Otros conceptos', unitPrice: payment.amount, taxRate }],
  })
}

// Asigna el siguiente consecutivo del prefijo dentro de la misma transacción que lo usa.
const nextNumber = async (tx: Prisma.TransactionClient, prefix: string) => {
  const counter = await tx.invoiceCounter.upsert({ where: { prefix }, update: { lastSequence: { increment: 1 } }, create: { prefix, lastSequence: 1 } })
  return { sequence: counter.lastSequence, number: `${prefix}-${String(counter.lastSequence).padStart(6, '0')}` }
}

const sendToElectronicProvider = async (invoiceId: string) => {
  const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, select: { number: true, issueDate: true, total: true, contractId: true } })
  const result = await getElectronicInvoiceProvider().send({ number: invoice.number ?? '', issueDate: invoice.issueDate ?? new Date(), total: invoice.total, contractId: invoice.contractId })
  return prisma.invoice.update({
    where: { id: invoiceId },
    data:
      result.status === 'ACCEPTED'
        ? { electronicStatus: ElectronicInvoiceStatus.ACCEPTED, cufe: result.cufe, electronicError: null }
        : { electronicStatus: ElectronicInvoiceStatus.REJECTED, electronicError: result.error },
    include: { lines: true },
  })
}

export const issueInvoice = async (invoiceId: string) => {
  const issued = await prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUnique({ where: { id: invoiceId }, select: { id: true, status: true, kind: true, paymentId: true, payment: { select: { status: true, paidDate: true } } } })
    if (!invoice) throw new Error('Factura no encontrada')
    if (invoice.status !== InvoiceStatus.DRAFT) throw new Error('Solo se emiten facturas en borrador')

    const prefix = invoicePrefix[invoice.kind]
    const { sequence, number } = await nextNumber(tx, prefix)
    const alreadyPaid = invoice.payment?.status === PaymentStatus.PAID
    return tx.invoice.update({
      where: { id: invoiceId },
      data: {
        prefix,
        sequence,
        number,
        issueDate: new Date(),
        status: alreadyPaid && invoice.kind === InvoiceKind.INVOICE ? InvoiceStatus.PAID : InvoiceStatus.ISSUED,
        paidDate: alreadyPaid ? (invoice.payment?.paidDate ?? new Date()) : null,
      },
    })
  })

  return sendToElectronicProvider(issued.id)
}

export const voidInvoice = async (invoiceId: string, reason: string) => {
  if (!reason.trim()) throw new Error('La anulación necesita un motivo')
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, select: { status: true, kind: true } })
  if (!invoice) throw new Error('Factura no encontrada')
  if (invoice.status === InvoiceStatus.VOID) throw new Error('La factura ya está anulada')
  if (invoice.status === InvoiceStatus.PAID) throw new Error('Una factura pagada se corrige con una nota crédito')

  return prisma.invoice.update({ where: { id: invoiceId }, data: { status: InvoiceStatus.VOID, voidedAt: new Date(), voidReason: reason.trim() }, include: { lines: true } })
}

// Corrige una factura emitida o pagada con una nota crédito por el total, emitida de inmediato.
export const createCreditNote = async (invoiceId: string, reason: string) => {
  if (!reason.trim()) throw new Error('La nota crédito necesita un motivo')
  const original = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { lines: true, creditNotes: { select: { id: true, status: true } } } })
  if (!original) throw new Error('Factura no encontrada')
  if (original.kind !== InvoiceKind.INVOICE) throw new Error('Solo se emiten notas crédito sobre facturas')
  if (original.status !== InvoiceStatus.ISSUED && original.status !== InvoiceStatus.PAID) throw new Error('La factura debe estar emitida o pagada')
  if (original.creditNotes.some((note) => note.status !== InvoiceStatus.VOID)) throw new Error('La factura ya tiene una nota crédito')

  const draft = await prisma.invoice.create({
    data: {
      kind: InvoiceKind.CREDIT_NOTE,
      contractId: original.contractId,
      paymentId: original.paymentId,
      relatedInvoiceId: original.id,
      notes: reason.trim(),
      subtotal: original.subtotal,
      taxTotal: original.taxTotal,
      total: original.total,
      lines: { create: original.lines.map((line) => ({ description: line.description, quantity: line.quantity, unitPrice: line.unitPrice, taxRate: line.taxRate, total: line.total })) },
    },
  })
  return issueInvoice(draft.id)
}

// Cuando un pago queda confirmado, sus facturas emitidas pasan a pagadas.
export const markInvoicesPaidForPayment = async (paymentId: string, paidDate: Date) =>
  prisma.invoice.updateMany({
    where: { paymentId, kind: InvoiceKind.INVOICE, status: InvoiceStatus.ISSUED },
    data: { status: InvoiceStatus.PAID, paidDate },
  })
