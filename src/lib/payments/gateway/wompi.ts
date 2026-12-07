import type { PaymentGateway } from './types'

// Esqueleto para conectar Wompi (https://docs.wompi.co). Pendiente de implementar con credenciales reales.
// - createTransaction: crear la transacción o el enlace de pago con la llave pública y la referencia del Payment.
// - parseWebhook: validar el checksum del evento con el secreto de eventos (WOMPI_EVENTS_SECRET) y mapear
//   APPROVED, DECLINED, VOIDED y ERROR a los resultados propios.
// Variables esperadas: WOMPI_PUBLIC_KEY, WOMPI_PRIVATE_KEY, WOMPI_EVENTS_SECRET.
const notConfigured = (): never => {
  throw new Error('El proveedor Wompi aún no está implementado. Usar PAYMENT_PROVIDER=simulated.')
}

export const wompiGateway: PaymentGateway = {
  name: 'wompi',
  createTransaction: async () => notConfigured(),
  parseWebhook: () => notConfigured(),
}
