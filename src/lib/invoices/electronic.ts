import { createHash } from 'node:crypto'

import { testMode } from '+/lib/testMode'

export type ElectronicInvoicePayload = { number: string; issueDate: Date; total: number; contractId: string }

export type ElectronicInvoiceResult = { status: 'ACCEPTED'; cufe: string } | { status: 'REJECTED'; error: string }

export interface ElectronicInvoiceProvider {
  readonly name: string
  send(payload: ElectronicInvoicePayload): Promise<ElectronicInvoiceResult>
}

// Proveedor simulado. Rechaza cuando el total termina en 13 para poder probar el camino de error.
// Para conectar un proveedor tecnológico real de la DIAN se implementa esta misma interfaz.
const simulatedProvider: ElectronicInvoiceProvider = {
  name: 'simulated',
  async send({ number, issueDate, total, contractId }) {
    if (Math.round(total) % 100 === 13) return { status: 'REJECTED', error: 'Rechazada por la DIAN (simulado)' }
    const cufe = createHash('sha384').update(`${number}|${issueDate.toISOString()}|${total}|${contractId}`).digest('hex')
    return { status: 'ACCEPTED', cufe }
  },
}

export const getElectronicInvoiceProvider = (): ElectronicInvoiceProvider => {
  const name = process.env.INVOICE_PROVIDER || (testMode.simulatedInvoicing ? 'simulated' : undefined)
  if (!name) throw new Error('Falta INVOICE_PROVIDER. La facturación simulada solo se usa con TEST_MODE=yes')
  if (name !== 'simulated') throw new Error(`INVOICE_PROVIDER desconocido: ${name}`)
  if (!testMode.simulatedInvoicing) throw new Error('La facturación simulada requiere TEST_MODE=yes')
  return simulatedProvider
}
