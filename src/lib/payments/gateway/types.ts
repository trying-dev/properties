import type { PaymentMethod } from '+/generated/prisma/client'

export type GatewayOutcome = 'APPROVED' | 'DECLINED' | 'PENDING' | 'EXPIRED'

export type CreateGatewayTransactionInput = {
  reference: string
  amount: number
  method: PaymentMethod
  description: string
  returnUrl: string
  // Solo el proveedor simulado lo usa para decidir el resultado.
  simulatedOutcome?: GatewayOutcome
}

export type GatewayTransaction = {
  providerReference: string
  status: GatewayOutcome
  checkoutUrl: string | null
  expiresAt: Date | null
  failureReason?: string
}

export type GatewayEvent = {
  eventId: string
  providerReference: string
  status: GatewayOutcome
  amount: number
  failureReason?: string
}

export interface PaymentGateway {
  readonly name: string
  createTransaction(input: CreateGatewayTransactionInput): Promise<GatewayTransaction>
  // Valida la firma del webhook y lo traduce a un evento propio. Devuelve null si la firma no es válida.
  parseWebhook(rawBody: string, signature: string | null): GatewayEvent | null
}
