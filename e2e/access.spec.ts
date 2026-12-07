import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

test.describe('Acceso por rol', () => {
  test('un administrador entra a su panel y a facturas', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin')
    await expect(page).toHaveURL(/\/dashboard\/admin$/)
    await page.goto('/dashboard/admin/invoices')
    await expect(page.getByRole('heading', { name: 'Facturas' })).toBeVisible()
  })

  test('un inquilino ve sus unidades', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/units')
    await expect(page).toHaveURL(/\/dashboard\/tenant\/units/)
  })

  for (const path of ['/dashboard/admin', '/dashboard/admin/payments', '/dashboard/admin/invoices', '/dashboard/admin/payouts']) {
    test(`un inquilino no entra a ${path}`, async ({ page }) => {
      await login(page, accounts.tenant)
      await page.goto(path)
      await expect(page).not.toHaveURL(new RegExp(`${path}$`))
    })
  }
})
