'use server'

import { revalidatePath } from 'next/cache'
import { InvoiceKind, InvoiceStatus, Prisma } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'
import { getCurrentAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { createCreditNote, createInvoiceDraft, createInvoiceFromPayment, issueInvoice, voidInvoice, type InvoiceLineInput } from '+/lib/invoices/service'

const invoiceInclude = {
  lines: true,
  contract: { select: { id: true, unit: { select: { unitNumber: true, property: { select: { id: true, name: true } } } }, tenant: { select: { user: { select: { name: true, lastName: true } } } } } },
  relatedInvoice: { select: { number: true } },
} satisfies Prisma.InvoiceInclude

export type AdminInvoiceRow = Prisma.InvoiceGetPayload<{ include: typeof invoiceInclude }>

// Solo facturas de contratos sobre propiedades que el administrador gestiona.
const scopedInvoiceWhere = async (): Promise<Prisma.InvoiceWhereInput | null> => {
  const scope = await getCurrentAdminScope()
  return scope ? { contract: { unit: { property: propertyAccessFilter(scope) } } } : null
}

export const getAdminInvoices = async () => {
  const where = await scopedInvoiceWhere()
  if (!where) return []
  return prisma.invoice.findMany({ where, include: invoiceInclude, orderBy: { createdAt: 'desc' } })
}

export const getAdminInvoice = async (invoiceId: string) => {
  const where = await scopedInvoiceWhere()
  if (!where) return null
  return prisma.invoice.findFirst({ where: { id: invoiceId, ...where }, include: invoiceInclude })
}

// Cuotas del administrador que todavía no tienen factura vigente y contratos para facturar a mano.
export const getInvoiceSources = async () => {
  const scope = await getCurrentAdminScope()
  if (!scope) return { payments: [], contracts: [] }
  const contractWhere: Prisma.ContractWhereInput = { unit: { property: propertyAccessFilter(scope) } }

  const [payments, contracts] = await Promise.all([
    prisma.payment.findMany({
      where: { contract: contractWhere, invoices: { none: { kind: InvoiceKind.INVOICE, status: { not: InvoiceStatus.VOID } } } },
      select: { id: true, amount: true, dueDate: true, contract: { select: { unit: { select: { unitNumber: true, property: { select: { name: true } } } } } } },
      orderBy: { dueDate: 'desc' },
      take: 50,
    }),
    prisma.contract.findMany({ where: contractWhere, select: { id: true, unit: { select: { unitNumber: true, property: { select: { name: true } } } } }, orderBy: { createdAt: 'desc' }, take: 100 }),
  ])
  return { payments, contracts }
}

type ActionResult = { success: true } | { success: false; error: string }

const run = async (invoiceId: string | null, action: () => Promise<unknown>): Promise<ActionResult> => {
  const where = await scopedInvoiceWhere()
  if (!where) return { success: false, error: 'Solo un administrador puede gestionar facturas' }
  if (invoiceId && !(await prisma.invoice.findFirst({ where: { id: invoiceId, ...where }, select: { id: true } }))) return { success: false, error: 'Factura no encontrada' }

  try {
    await action()
    revalidatePath('/dashboard/admin/invoices')
    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'No se pudo completar la acción' }
  }
}

export const createInvoiceFromPaymentAction = async (input: { paymentId: string; taxRate?: number }): Promise<ActionResult> => {
  const scope = await getCurrentAdminScope()
  if (!scope) return { success: false, error: 'Solo un administrador puede gestionar facturas' }
  const payment = await prisma.payment.findFirst({ where: { id: input.paymentId, contract: { unit: { property: propertyAccessFilter(scope) } } }, select: { id: true } })
  if (!payment) return { success: false, error: 'Pago no encontrado' }
  return run(null, () => createInvoiceFromPayment(payment.id, input.taxRate ?? 0))
}

export const createManualInvoiceAction = async (input: { contractId: string; lines: InvoiceLineInput[]; dueDate?: string; notes?: string }): Promise<ActionResult> => {
  const scope = await getCurrentAdminScope()
  if (!scope) return { success: false, error: 'Solo un administrador puede gestionar facturas' }
  const contract = await prisma.contract.findFirst({ where: { id: input.contractId, unit: { property: propertyAccessFilter(scope) } }, select: { id: true } })
  if (!contract) return { success: false, error: 'Contrato no encontrado' }
  return run(null, () => createInvoiceDraft({ contractId: contract.id, lines: input.lines, dueDate: input.dueDate ? new Date(input.dueDate) : undefined, notes: input.notes }))
}

export const issueInvoiceAction = async (input: { invoiceId: string }) => run(input.invoiceId, () => issueInvoice(input.invoiceId))

export const voidInvoiceAction = async (input: { invoiceId: string; reason: string }) => run(input.invoiceId, () => voidInvoice(input.invoiceId, input.reason))

export const createCreditNoteAction = async (input: { invoiceId: string; reason: string }) => run(input.invoiceId, () => createCreditNote(input.invoiceId, input.reason))
