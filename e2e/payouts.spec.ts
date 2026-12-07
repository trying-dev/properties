import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

test.describe.serial('Liquidación a dueños', () => {
  test('el administrador ve las liquidaciones del periodo y regenera sin duplicar', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/payouts')
    await expect(page.getByRole('heading', { name: 'Liquidaciones a dueños' })).toBeVisible()

    await expect(page.getByRole('row', { name: /Roberto Gutierrez Pena/ })).toBeVisible()
    await expect(page.getByRole('row', { name: /Clara Montoya Rios/ })).toBeVisible()

    await page.getByRole('button', { name: 'Generar liquidación' }).click()
    await expect(page.getByText(/Liquidación generada: 2 dueño/)).toBeVisible()
    await expect(page.getByRole('row', { name: /Roberto Gutierrez Pena/ })).toHaveCount(1)
  })

  test('el administrador marca pagada la liquidación de un dueño', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/payouts')

    const row = page.getByRole('row', { name: /Roberto Gutierrez Pena/ })
    await expect(row.getByText('Por pagar')).toBeVisible()
    await row.getByRole('button', { name: 'Marcar pagado' }).click()
    await expect(row.getByText('Por pagar')).toHaveCount(0)
    await expect(page.getByRole('row', { name: /Clara Montoya Rios/ }).getByText('Por pagar')).toBeVisible()
  })

  test('el dueño ve su propia liquidación y no la de otro dueño', async ({ page }) => {
    await login(page, accounts.owner)
    await page.goto('/dashboard/owner')
    await expect(page).toHaveURL(/\/dashboard\/owner/)
    await expect(page.getByText(/Tibabuyes/).first()).toBeVisible()
    await expect(page.getByText(/Clara Montoya/)).toHaveCount(0)
  })

  test('un dueño no entra al panel de liquidaciones del administrador', async ({ page }) => {
    await login(page, accounts.owner)
    await page.goto('/dashboard/admin/payouts')
    await expect(page).not.toHaveURL(/\/dashboard\/admin\/payouts$/)
  })
})
