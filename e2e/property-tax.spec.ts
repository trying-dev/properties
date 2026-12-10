import { expect, test } from '@playwright/test'

import { accounts, dateInDays, login, rowWith, selectProperty } from './helpers'

// Un año lejano evita confundir la fila con el predial que siembra el seed.
const year = '2031'

test.describe.serial('Predial', () => {
  test('el administrador registra el predial con su fecha límite', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/property-tax')
    await page.getByRole('button', { name: 'Nuevo' }).click()

    await selectProperty(page)
    await page.locator('label', { hasText: 'Año gravable' }).locator('input').fill(year)
    await page.getByPlaceholder('Ej. 1200000').fill('990000')
    await page.locator('label', { hasText: 'Fecha límite' }).locator('input').fill(dateInDays(15))
    await page.getByRole('button', { name: 'Crear' }).click()

    const row = rowWith(page, year)
    await expect(row).toBeVisible()
    await expect(row).toContainText('$990.000')
    await expect(row.getByText('Sin pagar', { exact: true })).toBeVisible()
  })

  test('sin valor el formulario avisa y no crea nada', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/property-tax')
    await page.getByRole('button', { name: 'Nuevo' }).click()
    await selectProperty(page)
    await page.getByRole('button', { name: 'Crear' }).click()
    await expect(page.getByText('El valor debe ser mayor a 0')).toBeVisible()
  })

  test('marcarlo pagado guarda la fecha de pago', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/property-tax')
    const row = rowWith(page, year)
    await row.getByRole('button', { name: 'Marcar pagado' }).click()
    // Fecha fuera del mes en curso, para no alterar la liquidación que revisan otras pruebas.
    await row.locator('label', { hasText: 'Fecha pago' }).locator('input').fill(dateInDays(-60))
    await row.locator('label', { hasText: 'Comprobante' }).locator('input').fill('RC-E2E-77')
    await row.getByRole('button', { name: 'Guardar' }).click()

    await expect(row.getByText('Pagado', { exact: true })).toBeVisible()
    await expect(row.getByRole('button', { name: 'Marcar pagado' })).toHaveCount(0)
  })

  test('el predial pagado se puede eliminar', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/property-tax')
    await rowWith(page, year).getByRole('button', { name: 'Eliminar' }).click()
    await expect(rowWith(page, year)).toHaveCount(0)
  })
})
