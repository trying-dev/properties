import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

import { testMode } from '+/lib/testMode'

import type { CreateGatewayTransactionInput, GatewayEvent, GatewayOutcome, GatewayTransaction, PaymentGateway } from './types'

const simulatedSecret = () => {
  if (!testMode.gatewaySecret) throw new Error('Falta SIMULATED_GATEWAY_SECRET o TEST_MODE=yes para usar la pasarela simulada')
  return testMode.gatewaySecret
}
const EXPIRATION_MINUTES = 30

export const signSimulatedPayload = (rawBody: string) => createHmac('sha256', simulatedSecret()).update(rawBody).digest('hex')

// Sin resultado explícito, el monto decide. Termina en 13 se rechaza, en 17 queda pendiente y en 19 expira.
const outcomeFromAmount = (amount: number): GatewayOutcome => {
  const lastDigits = Math.round(amount) % 100
  if (lastDigits === 13) return 'DECLINED'
  if (lastDigits === 17) return 'PENDING'
  if (lastDigits === 19) return 'EXPIRED'
  return 'APPROVED'
}

export const simulatedGateway: PaymentGateway = {
  name: 'simulated',

  async createTransaction(input: CreateGatewayTransactionInput): Promise<GatewayTransaction> {
    const status = input.simulatedOutcome ?? outcomeFromAmount(input.amount)
    return {
      providerReference: `sim_${randomUUID()}`,
      status,
      checkoutUrl: status === 'PENDING' ? `${input.returnUrl}?simulated=pending` : null,
      expiresAt: new Date(Date.now() + EXPIRATION_MINUTES * 60_000),
      failureReason: status === 'DECLINED' ? 'Fondos insuficientes (simulado)' : status === 'EXPIRED' ? 'La transacción expiró (simulado)' : undefined,
    }
  },

  parseWebhook(rawBody: string, signature: string | null): GatewayEvent | null {
    if (!signature) return null
    const expected = Buffer.from(signSimulatedPayload(rawBody))
    const received = Buffer.from(signature)
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null

    try {
      const body = JSON.parse(rawBody) as Partial<GatewayEvent>
      if (!body.eventId || !body.providerReference || !body.status || typeof body.amount !== 'number') return null
      return { eventId: body.eventId, providerReference: body.providerReference, status: body.status, amount: body.amount, failureReason: body.failureReason }
    } catch {
      return null
    }
  },
}
