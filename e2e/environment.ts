// Entorno de las pruebas de navegador. Siempre una base SQLite propia, nunca Turso, y todo simulado.
export const E2E_PORT = 3100
export const E2E_PASSWORD = 'e2e-password-123'
export const CRON_SECRET = 'e2e-cron-secret'

// Servidores extra con la base sin preparar, para probar la pantalla /db-no-ready.
export const EMPTY_DB_PORT = 3101 // sin ninguna tabla
export const NO_DATA_DB_PORT = 3102 // con tablas y sin usuarios

type ServerOptions = { port: number; database: string; distDir: string }

export const serverEnvironment = ({ port, database, distDir }: ServerOptions): Record<string, string> => ({
  NODE_ENV: 'development',
  DATABASE_URL: `file:./prisma/db/${database}`,
  DATABASE_AUTH_TOKEN: '',
  NEXT_PUBLIC_APP_URL: `http://localhost:${port}`,
  NEXT_DIST_DIR: distDir,
  TEST_MODE: 'yes',
  CRON_SECRET: CRON_SECRET,
  SEED_PASSWORD: E2E_PASSWORD,
  NEXT_PUBLIC_PASSWORD_DEMO: E2E_PASSWORD,
  FROM_EMAIL: process.env.FROM_EMAIL || 'e2e@example.com',
  RESEND_API_KEY: process.env.RESEND_API_KEY || 're_e2e_dummy',
  RESEND_EMAIL_TEST: process.env.RESEND_EMAIL_TEST || 'e2e-inbox@example.com',
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || 'e2e-secret-e2e-secret-e2e-secret-1234',
  PAYMENT_PROVIDER: '',
  INVOICE_PROVIDER: '',
  STORAGE_PROVIDER: '',
  STORAGE_LOCAL_DIR: '.e2e-storage',
})

export const e2eEnvironment = serverEnvironment({ port: E2E_PORT, database: 'e2e.db', distDir: '.next-e2e' })
export const emptyDbEnvironment = serverEnvironment({ port: EMPTY_DB_PORT, database: 'e2e-empty.db', distDir: '.next-e2e-empty' })
export const noDataDbEnvironment = serverEnvironment({ port: NO_DATA_DB_PORT, database: 'e2e-nodata.db', distDir: '.next-e2e-nodata' })
