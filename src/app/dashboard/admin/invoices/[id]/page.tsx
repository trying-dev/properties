import { notFound } from 'next/navigation'

import { getAdminInvoice } from '+/actions/invoices'
import PrintButton from './PrintButton'

const money = (value: number) => `$${value.toLocaleString('es-CO')}`
const date = (value?: Date | null) => (value ? value.toLocaleDateString('es-CO') : '-')

const statusLabel = { DRAFT: 'Borrador', ISSUED: 'Emitida', PAID: 'Pagada', VOID: 'Anulada' } as const

// Documento imprimible. La impresión del navegador genera el PDF.
export default async function InvoiceDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const invoice = await getAdminInvoice(id)
  if (!invoice) notFound()

  const tenantName = `${invoice.contract.tenant?.user?.name ?? ''} ${invoice.contract.tenant?.user?.lastName ?? ''}`.trim()
  const title = invoice.kind === 'CREDIT_NOTE' ? 'Nota crédito' : 'Factura'

  return (
    <main className="mx-auto max-w-3xl bg-white p-8 text-gray-900 print:p-0">
      <div className="mb-6 flex items-start justify-between print:hidden">
        <a href="/dashboard/admin/invoices" className="text-sm text-gray-600 hover:underline">Volver</a>
        <PrintButton />
      </div>

      <header className="flex items-start justify-between border-b border-gray-300 pb-4">
        <div>
          <h1 className="text-2xl font-bold">{title} {invoice.number ?? '(borrador)'}</h1>
          <p className="text-sm text-gray-600">Estado: {statusLabel[invoice.status]}</p>
          {invoice.relatedInvoice?.number && <p className="text-sm text-gray-600">Corrige la factura {invoice.relatedInvoice.number}</p>}
        </div>
        <div className="text-right text-sm text-gray-600">
          <p>Fecha de emisión {date(invoice.issueDate)}</p>
          <p>Vencimiento {date(invoice.dueDate)}</p>
        </div>
      </header>

      <section className="my-4 text-sm">
        <p><span className="font-semibold">Cliente</span> {tenantName || '-'}</p>
        <p><span className="font-semibold">Inmueble</span> {invoice.contract.unit.property.name}, unidad {invoice.contract.unit.unitNumber}</p>
      </section>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-300 text-left">
            <th className="py-2">Concepto</th>
            <th className="py-2 text-right">Cantidad</th>
            <th className="py-2 text-right">Valor unitario</th>
            <th className="py-2 text-right">Impuesto</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line) => (
            <tr key={line.id} className="border-b border-gray-100">
              <td className="py-2">{line.description}</td>
              <td className="py-2 text-right">{line.quantity}</td>
              <td className="py-2 text-right">{money(line.unitPrice)}</td>
              <td className="py-2 text-right">{line.taxRate}%</td>
              <td className="py-2 text-right">{money(line.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-4 w-60 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(invoice.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Impuestos</dt><dd>{money(invoice.taxTotal)}</dd></div>
        <div className="flex justify-between border-t border-gray-300 pt-1 text-base font-bold"><dt>Total</dt><dd>{money(invoice.total)}</dd></div>
      </dl>

      {invoice.cufe && <p className="mt-6 break-all text-xs text-gray-500">CUFE {invoice.cufe}</p>}
      {invoice.electronicStatus === 'REJECTED' && <p className="mt-2 text-xs text-red-600">Rechazada por el proveedor electrónico. {invoice.electronicError}</p>}
      {invoice.notes && <p className="mt-4 text-sm text-gray-600">{invoice.notes}</p>}
    </main>
  )
}
