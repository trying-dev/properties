// Único lugar que decide qué cosas de prueba están permitidas. Se controla con una variable, TEST_MODE.
// TEST_MODE=yes lo activa, TEST_MODE=no lo apaga. Sin definir, queda activo fuera de producción y apagado en producción.
const explicit = process.env.TEST_MODE?.toLowerCase()
const enabled = explicit ? explicit === 'yes' : process.env.NODE_ENV !== 'production'
const confirmed = explicit === 'yes'

export const testMode = {
  enabled,
  // Pasarela de pagos y facturación electrónica simuladas, con un secreto de desarrollo si no hay uno propio.
  simulatedPayments: enabled,
  simulatedInvoicing: enabled,
  gatewaySecret: process.env.SIMULATED_GATEWAY_SECRET || (enabled ? 'simulated-gateway-dev-secret' : undefined),
  // Archivos en la carpeta local en lugar de un servicio externo.
  localFileStorage: enabled,
  // Todos los correos salen hacia esta dirección en lugar de la del destinatario.
  emailRedirectTo: enabled ? process.env.RESEND_EMAIL_TEST : undefined,
  requireEmailRedirect: confirmed,
  // Sembrar borra toda la base, por eso sobre una base remota exige TEST_MODE=yes escrito a propósito.
  allowSeedOnRemoteDatabase: confirmed,
}
