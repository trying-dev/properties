import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

const title = 'Cambio de cerradura E2E'

// Se elige la unidad por su etiqueta para no depender del orden de la lista.
const selectUnit = async (page: import('@playwright/test').Page) => {
  const unit = page.locator('label', { hasText: 'Unidad' }).locator('select')
  await unit.selectOption({ label: 'Casa Tibabuyes · 101' })
  await expect(unit.locator('option:checked')).toHaveText('Casa Tibabuyes · 101')
}

test.describe.serial('Mantenimiento con costo para el dueño', () => {
  test('el administrador crea un mantenimiento correctivo a cargo del dueño', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/maintenance')
    await page.getByRole('button', { name: 'Nuevo' }).click()

    await selectUnit(page)
    await page.locator('label', { hasText: 'Tipo' }).locator('select').selectOption({ label: 'Correctivo' })
    await page.locator('label', { hasText: 'Costo lo asume' }).locator('select').selectOption({ label: 'Dueño' })
    await page.getByPlaceholder('Ej. Reparación calentador').fill(title)
    await page.getByRole('button', { name: 'Crear' }).click()

    const row = page.getByRole('row', { name: new RegExp(title) })
    await expect(row).toBeVisible()
    await expect(row.getByText('Pendiente')).toBeVisible()
    await expect(row.getByText('Dueño')).toBeVisible()
  })

  test('completarlo registra el costo real y la solución', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/maintenance')

    const row = page.getByRole('row', { name: new RegExp(title) })
    await row.getByRole('button', { name: 'Completar' }).click()
    await page.locator('label', { hasText: 'Costo real' }).locator('input').fill('85000')
    await page.locator('label', { hasText: 'Solución' }).locator('input').fill('Se cambió el cilindro y se entregaron 3 llaves')
    await page.getByRole('button', { name: 'Guardar' }).click()

    await expect(row.getByText('Terminado')).toBeVisible()
    await expect(row.getByText('$85.000')).toBeVisible()
  })

  test('el costo del dueño se descuenta de su liquidación', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/payouts')

    // El seed deja $12.796.000 por pagar con un mantenimiento de $350.000 ya descontado. Se suman $85.000 más.
    await expect(page.getByText('Total por pagar a dueños:')).toContainText('$12.796.000')
    await page.getByRole('button', { name: 'Generar liquidación' }).click()
    await expect(page.getByText(/Liquidación generada/)).toBeVisible()
    await expect(page.getByText('Total por pagar a dueños:')).toContainText('$12.711.000')
  })

  test('un inquilino no entra a mantenimiento', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/admin/maintenance')
    await expect(page).not.toHaveURL(/\/dashboard\/admin\/maintenance$/)
  })
})
