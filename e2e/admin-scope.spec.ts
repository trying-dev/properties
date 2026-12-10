import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

// El super administrador no gestiona Tibabuyes de forma directa. Igual que en pagos y facturas, ve sus módulos de operación.
const operationModules = [
  { path: '/dashboard/admin/maintenance', heading: 'Mantenimiento' },
  { path: '/dashboard/admin/inspections', heading: 'Inspecciones' },
  { path: '/dashboard/admin/meters', heading: 'Medidores' },
  { path: '/dashboard/admin/security', heading: 'Seguridad' },
  { path: '/dashboard/admin/documents', heading: 'Documentación' },
  { path: '/dashboard/admin/property-tax', heading: 'Predial' },
  { path: '/dashboard/admin/insurance', heading: 'Pólizas de seguro' },
]

test.describe('Alcance del super administrador', () => {
  for (const operationModule of operationModules) {
    test(`ve los registros de Tibabuyes en ${operationModule.path}`, async ({ page }) => {
      await login(page, accounts.admin)
      await page.goto(operationModule.path)
      await expect(page.getByRole('heading', { name: operationModule.heading, exact: true }).first()).toBeVisible()
      await expect(page.locator('main').getByText('Casa Tibabuyes').first()).toBeVisible()
    })
  }

  test('ve las alertas de todas las propiedades', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/alerts')
    await expect(page.locator('main a').filter({ hasText: 'Casa Tibabuyes' }).first()).toBeVisible()
  })
})
