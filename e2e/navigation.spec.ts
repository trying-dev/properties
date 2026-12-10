import { expect, test, type Page } from '@playwright/test'

import { unitIdByNumber } from './database'
import { accounts, login, TIBABUYES_ID } from './helpers'

// Recorre cada pantalla por rol. Comprueba que abre sin error ni 404 y mide el tiempo hasta que termina de cargar los datos.
// La primera visita compila la página en modo desarrollo, así que se mide la segunda.

const adminRoutes = [
  '/dashboard/admin',
  ...['access', 'administrators', 'alerts', 'applications', 'arrears', 'cases', 'discipline', 'documents', 'emergencies', 'formats', 'gestion-de-inquilinos', 'inspections', 'insurance', 'invoices', 'maintenance', 'manual', 'meters', 'notifications', 'nuevo-proceso', 'payments', 'payouts', 'properties', 'property-tax', 'security', 'units'].map((name) => `/dashboard/admin/${name}`),
  `/dashboard/admin/properties/${TIBABUYES_ID}`,
]
const tenantRoutes = ['/dashboard/tenant', ...['units', 'notifications', 'processes', 'favoritos', 'cases', 'access', 'discipline', 'perfil'].map((name) => `/dashboard/tenant/${name}`)]
const publicRoutes = ['/', '/sobre-nosotros', '/contacto', '/terminos', '/privacidad', '/manual']

// Presupuesto generoso para modo desarrollo. El informe imprime el tiempo real de cada pantalla.
const WARM_BUDGET_MS = 6_000
const timings: { route: string; ms: number }[] = []

const visit = async (page: Page, route: string) => {
  const startedAt = Date.now()
  const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('networkidle').catch(() => undefined)
  // Las pantallas de cliente muestran "Cargando…" mientras piden sus datos.
  await expect(page.getByText(/^Cargando/)).toHaveCount(0, { timeout: 30_000 })
  return { response, ms: Date.now() - startedAt }
}

const checkRoute = async (page: Page, route: string) => {
  await visit(page, route)
  const { response, ms } = await visit(page, route)
  timings.push({ route, ms })

  expect(response?.status(), `${route} respondió con error`).toBeLessThan(400)
  await expect(page, `${route} redirigió a otra página`).toHaveURL(new RegExp(`${route.replace(/[/]/g, '\\/')}(\\?.*)?$`))
  await expect(page.getByText('Página no encontrada')).toHaveCount(0)
  await expect(page.getByText(/Algo salió mal|Application error|Unhandled Runtime Error/)).toHaveCount(0)
  await expect(page.getByRole('heading').first()).toBeVisible()
  expect(ms, `${route} tardó ${ms} ms`).toBeLessThan(WARM_BUDGET_MS)
}

test.describe.serial('Navegación y tiempos de carga', () => {
  test.setTimeout(10 * 60_000)

  test('pantallas públicas', async ({ page }) => {
    for (const route of publicRoutes) await checkRoute(page, route)
    await checkRoute(page, `/units/${await unitIdByNumber(TIBABUYES_ID, '101')}`)
  })

  test('pantallas del administrador', async ({ page }) => {
    await login(page, accounts.admin)
    for (const route of adminRoutes) await checkRoute(page, route)
    await checkRoute(page, `/dashboard/admin/units/${await unitIdByNumber(TIBABUYES_ID, '101')}`)
  })

  test('pantallas del inquilino', async ({ page }) => {
    await login(page, accounts.tenant)
    for (const route of tenantRoutes) await checkRoute(page, route)
  })

  test('panel del dueño', async ({ page }) => {
    await login(page, accounts.owner)
    await checkRoute(page, '/dashboard/owner')
  })

  test.afterAll(() => {
    const sorted = [...timings].sort((a, b) => b.ms - a.ms)
    console.log(`\nTiempos de carga con la página ya compilada (${timings.length} pantallas)`)
    for (const { route, ms } of sorted) console.log(`${String(ms).padStart(6)} ms  ${route}`)
  })
})
