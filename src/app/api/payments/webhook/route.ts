import { NextResponse } from 'next/server'

import { getPaymentGateway } from '+/lib/payments/gateway'
import { applyGatewayEvent } from '+/lib/payments/gatewayService'

export const dynamic = 'force-dynamic'

// Recibe los eventos de la pasarela. La firma se valida antes de tocar cualquier dato.
export async function POST(request: Request) {
  const rawBody = await request.text()
  const signature = request.headers.get('x-gateway-signature')

  const gateway = getPaymentGateway()
  const event = gateway.parseWebhook(rawBody, signature)
  if (!event) return NextResponse.json({ error: 'Firma inválida' }, { status: 401 })

  const result = await applyGatewayEvent(event)
  return NextResponse.json({ result }, { status: result === 'unknown-transaction' ? 404 : 200 })
}
