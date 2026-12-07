import 'dotenv/config'
import { defineConfig, devices } from '@playwright/test'

import { e2eEnvironment, E2E_PORT, EMPTY_DB_PORT, emptyDbEnvironment, NO_DATA_DB_PORT, noDataDbEnvironment } from './e2e/environment'

const server = (port: number, kind: string, env: Record<string, string>) => ({
  command: `pnpm exec tsx e2e/prepare-db.ts ${kind} && pnpm exec next dev -p ${port}`,
  url: `http://localhost:${port}`,
  reuseExistingServer: false,
  timeout: 180_000,
  env,
})

export default defineConfig({
  testDir: './e2e',
  // Los escenarios comparten una base sembrada. En serie evitan que se pisen entre sí.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  // El primer acceso a cada página compila en frío. Los tiempos de espera lo toleran.
  expect: { timeout: 20_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    navigationTimeout: 90_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-CO',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    server(E2E_PORT, 'completa', e2eEnvironment),
    server(EMPTY_DB_PORT, 'vacia', emptyDbEnvironment),
    server(NO_DATA_DB_PORT, 'sin-datos', noDataDbEnvironment),
  ],
})
