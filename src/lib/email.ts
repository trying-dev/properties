import { testMode } from '+/lib/testMode'

export type EmailTargetResult =
  | { ok: true; from: string; to: string; isTestMode: boolean }
  | { ok: false; error: string; isTestMode: boolean }

export const resolveEmailTargets = (targetEmail?: string | null): EmailTargetResult => {
  const testEmail = testMode.emailRedirectTo
  // Con TEST_MODE=yes escrito a propósito nunca se escribe a un destinatario real. Por defecto en desarrollo solo se desvía si hay dirección.
  const isTestMode = testMode.requireEmailRedirect || !!testEmail
  const fromEmail = process.env.FROM_EMAIL

  if (!fromEmail) {
    return { ok: false, error: 'Falta FROM_EMAIL para enviar correos', isTestMode }
  }

  if (isTestMode) {
    if (!testEmail) {
      return { ok: false, error: 'Falta RESEND_EMAIL_TEST para el modo de pruebas', isTestMode }
    }
    return { ok: true, from: fromEmail, to: testEmail, isTestMode }
  }

  if (!targetEmail) {
    return { ok: false, error: 'Email destino no definido', isTestMode }
  }

  return { ok: true, from: fromEmail, to: targetEmail, isTestMode }
}
