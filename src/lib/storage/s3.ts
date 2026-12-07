import type { StorageProvider } from './types'

// Esqueleto para S3 o Cloudflare R2 (API compatible con S3). Pendiente de implementar con credenciales reales.
// - put: PutObject con ContentType. Para videos grandes conviene subida directa con URL prefirmada.
// - urlFor: URL pública del CDN para public/, y URL prefirmada de corta duración para private/.
// Variables esperadas: S3_BUCKET, S3_REGION, S3_ENDPOINT (R2), S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL.
const notConfigured = (): never => {
  throw new Error('El proveedor S3 aún no está implementado. Usar STORAGE_PROVIDER=local.')
}

export const s3StorageProvider: StorageProvider = {
  name: 's3',
  put: async () => notConfigured(),
  get: async () => notConfigured(),
  remove: async () => notConfigured(),
  urlFor: () => notConfigured(),
}
