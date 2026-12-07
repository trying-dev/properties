'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
import { InvoiceStatus } from '+/generated/prisma/enums'

import Header from '+/components/Header'
import {
  createCreditNoteAction,
  createInvoiceFromPaymentAction,
  createManualInvoiceAction,
  getAdminInvoices,
  getInvoiceSources,
  issueInvoiceAction,
  voidInvoiceAction,
  type AdminInvoiceRow,
} from '+/actions/invoices'

const statusLabel: Record<InvoiceStatus, string> = { DRAFT: 'Borrador', ISSUED: 'Emitida', PAID: 'Pagada', VOID: 'Anulada' }
const statusStyle: Record<InvoiceStatus, string> = {
  DRAFT: 'bg-gray-100 text-gray-600',
  ISSUED: 'bg-blue-100 text-blue-700',
  PAID: 'bg-green-100 text-green-700',
  VOID: 'bg-red-100 text-red-700',
}

const money = (value: number) => `$${value.toLocaleString('es-CO')}`
const unitLabel = (unit: { unitNumber: string; property: { name: string } }) => `${unit.property.name} · ${unit.unitNumber}`

type Sources = Awaited<ReturnType<typeof getInvoiceSources>>

export default function AdminInvoicesPage() {
  const [rows, setRows] = useState<AdminInvoiceRow[]>([])
  const [sources, setSources] = useState<Sources>({ payments: [], contracts: [] })
  const [isLoading, setIsLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [fromPaymentId, setFromPaymentId] = useState('')
  const [manualContractId, setManualContractId] = useState('')
  const [manualConcept, setManualConcept] = useState('')
  const [manualAmount, setManualAmount] = useState('')
  const [manualTax, setManualTax] = useState('0')

  const [reasonFor, setReasonFor] = useState<{ id: string; kind: 'void' | 'credit' } | null>(null)
  const [reason, setReason] = useState('')

  const load = async () => {
    const [list, source] = await Promise.all([getAdminInvoices(), getInvoiceSources()])
    setRows(list)
    setSources(source)
  }

  useEffect(() => {
    const init = async () => {
      try {
        await load()
      } catch (err) {
        console.error('Error loading invoices:', err)
        setError('No se pudieron cargar las facturas')
      } finally {
        setIsLoading(false)
      }
    }
    init()
  }, [])

  const run = async (action: () => Promise<{ success: boolean; error?: string }>) => {
    setBusy(true)
    setError(null)
    try {
      const result = await action()
      if (!result.success) setError(result.error ?? 'No se pudo completar la acción')
      else await load()
      return result.success
    } finally {
      setBusy(false)
    }
  }

  const handleFromPayment = async () => {
    if (!fromPaymentId) return setError('Selecciona una cuota')
    if (await run(() => createInvoiceFromPaymentAction({ paymentId: fromPaymentId }))) setFromPaymentId('')
  }

  const handleManual = async () => {
    if (!manualContractId || !manualConcept.trim() || Number(manualAmount) <= 0) return setError('Completa contrato, concepto y valor')
    const created = await run(() =>
      createManualInvoiceAction({ contractId: manualContractId, lines: [{ description: manualConcept, unitPrice: Number(manualAmount), taxRate: Number(manualTax) || 0 }] }),
    )
    if (created) {
      setManualConcept('')
      setManualAmount('')
    }
  }

  const handleReason = async () => {
    if (!reasonFor) return
    const action = reasonFor.kind === 'void' ? voidInvoiceAction : createCreditNoteAction
    if (await run(() => action({ invoiceId: reasonFor.id, reason }))) {
      setReasonFor(null)
      setReason('')
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <Link href="/dashboard/admin" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 mb-6">
          <FileText className="h-6 w-6" /> Facturas
        </h1>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <section className="mb-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
            <p className="text-sm font-semibold text-gray-900">Crear desde una cuota</p>
            <select value={fromPaymentId} onChange={(e) => setFromPaymentId(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              <option value="">Selecciona una cuota sin factura</option>
              {sources.payments.map((p) => (
                <option key={p.id} value={p.id}>
                  {unitLabel(p.contract.unit)} · {money(p.amount)} · {new Date(p.dueDate).toLocaleDateString('es-CO')}
                </option>
              ))}
            </select>
            <button type="button" disabled={busy} onClick={handleFromPayment} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Crear borrador
            </button>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
            <p className="text-sm font-semibold text-gray-900">Crear a mano</p>
            <select value={manualContractId} onChange={(e) => setManualContractId(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              <option value="">Selecciona un contrato</option>
              {sources.contracts.map((c) => (
                <option key={c.id} value={c.id}>{unitLabel(c.unit)}</option>
              ))}
            </select>
            <input value={manualConcept} onChange={(e) => setManualConcept(e.target.value)} placeholder="Concepto" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input value={manualAmount} onChange={(e) => setManualAmount(e.target.value)} type="number" min={0} placeholder="Valor" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <input value={manualTax} onChange={(e) => setManualTax(e.target.value)} type="number" min={0} placeholder="Impuesto %" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <button type="button" disabled={busy} onClick={handleManual} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Crear borrador
            </button>
          </div>
        </section>

        {reasonFor && (
          <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
            <p className="text-sm font-semibold text-amber-900">{reasonFor.kind === 'void' ? 'Motivo de la anulación' : 'Motivo de la nota crédito'}</p>
            <input value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-amber-300 px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={handleReason} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirmar</button>
              <button type="button" onClick={() => setReasonFor(null)} className="rounded-lg px-4 py-2 text-sm text-gray-700">Cancelar</button>
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="text-gray-500">Cargando…</p>
        ) : rows.length === 0 ? (
          <p className="text-gray-500">Aún no hay facturas.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="px-4 py-3">Número</th>
                  <th className="px-4 py-3">Inmueble</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Electrónica</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {row.kind === 'CREDIT_NOTE' ? 'Nota crédito ' : ''}
                      {row.number ?? 'Borrador'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{unitLabel(row.contract.unit)}</td>
                    <td className="px-4 py-3 text-right">{money(row.total)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusStyle[row.status]}`}>{statusLabel[row.status]}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{row.electronicStatus === 'ACCEPTED' ? 'Aceptada' : row.electronicStatus === 'REJECTED' ? 'Rechazada' : '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-3 text-xs font-semibold">
                        <Link href={`/dashboard/admin/invoices/${row.id}`} className="text-blue-600 hover:underline">Ver</Link>
                        {row.status === 'DRAFT' && (
                          <button type="button" disabled={busy} onClick={() => run(() => issueInvoiceAction({ invoiceId: row.id }))} className="text-green-700 hover:underline">Emitir</button>
                        )}
                        {(row.status === 'DRAFT' || row.status === 'ISSUED') && (
                          <button type="button" onClick={() => setReasonFor({ id: row.id, kind: 'void' })} className="text-red-600 hover:underline">Anular</button>
                        )}
                        {row.kind === 'INVOICE' && (row.status === 'ISSUED' || row.status === 'PAID') && (
                          <button type="button" onClick={() => setReasonFor({ id: row.id, kind: 'credit' })} className="text-amber-700 hover:underline">Nota crédito</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}
