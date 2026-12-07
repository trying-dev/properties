// Los cron de Vercel envían el secreto como "Authorization: Bearer <CRON_SECRET>".
// Sin secreto configurado la ruta solo se acepta fuera de producción, para no dejarla abierta por olvido.
export const isCronRequestAuthorized = (authorizationHeader: string | null) => {
  const secret = process.env.CRON_SECRET
  if (!secret) return process.env.NODE_ENV !== 'production'
  return authorizationHeader === `Bearer ${secret}`
}
