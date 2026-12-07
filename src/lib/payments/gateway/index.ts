import { testMode } from '+/lib/testMode'

import { simulatedGateway } from './simulated'
import type { PaymentGateway } from './types'
import { wompiGateway } from './wompi'

const gateways: Record<string, PaymentGateway> = {
  simulated: simulatedGateway,
  wompi: wompiGateway,
}

export const getPaymentGateway = (): PaymentGateway => {
  const name = process.env.PAYMENT_PROVIDER || (testMode.simulatedPayments ? 'simulated' : undefined)
  if (!name) throw new Error('Falta PAYMENT_PROVIDER. La pasarela simulada solo se usa con TEST_MODE=yes')
  if (name === 'simulated' && !testMode.simulatedPayments) throw new Error('La pasarela simulada requiere TEST_MODE=yes')
  const gateway = gateways[name]
  if (!gateway) throw new Error(`PAYMENT_PROVIDER desconocido: ${name}`)
  return gateway
}

export type { GatewayEvent, GatewayOutcome, GatewayTransaction, PaymentGateway } from './types'
