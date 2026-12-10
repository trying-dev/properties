import { expect, test, type Page } from '@playwright/test'

import { accounts, dateInDays, login, selectProperty } from './helpers'

const serial = 'E2E-AGUA-001'

const meterCard = (page: Page) => page.getByTestId('meter-card').filter({ hasText: serial })

const addReading = async (page: Page, value: string, date: string) => {
  const card = meterCard(page)
  await card.locator('label', { hasText: 'Nueva lectura' }).locator('input').fill(value)
  await card.locator('label', { hasText: 'Fecha' }).locator('input').fill(date)
  await card.getByRole('button', { name: 'Registrar' }).click()
}

test.describe.serial('Medidores y lecturas', () => {
  test('el administrador registra un medidor de agua de la zona común', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/meters')
    await page.getByRole('button', { name: 'Nuevo' }).click()

    await selectProperty(page)
    await page.locator('label', { hasText: 'Tipo' }).locator('select').selectOption({ label: 'Agua' })
    await page.getByPlaceholder('Opcional').first().fill(serial)
    await page.getByPlaceholder('Ej. Codensa').fill('Acueducto E2E')
    await page.getByPlaceholder('Ej. m³, kWh').fill('m³')
    await page.getByRole('button', { name: 'Crear' }).click()

    await expect(meterCard(page)).toBeVisible()
    await expect(meterCard(page)).toContainText('General')
  })

  test('dos lecturas seguidas calculan el consumo contra la anterior', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/meters')
    await meterCard(page).getByRole('button', { name: 'Lecturas' }).click()

    await addReading(page, '100', dateInDays(-30))
    await expect(meterCard(page).getByRole('row')).toHaveCount(2)
    await addReading(page, '135', dateInDays(0))
    await expect(meterCard(page).getByRole('row')).toHaveCount(3)

    // La lectura más reciente va primero. La primera queda sin consumo porque no tiene una previa.
    const latest = meterCard(page).getByRole('row').nth(1)
    await expect(latest.getByRole('cell').nth(1)).toHaveText('135')
    await expect(latest.getByRole('cell').nth(2)).toHaveText('35')
    await expect(meterCard(page).getByRole('row').nth(2).getByRole('cell').nth(2)).toHaveText('—')
  })

  test('desactivar el medidor lo marca como inactivo', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/meters')
    await meterCard(page).getByRole('button', { name: 'Desactivar' }).click()
    await expect(meterCard(page)).toContainText('(inactivo)')
  })

  test('un inquilino no entra a medidores', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/admin/meters')
    await expect(page).not.toHaveURL(/\/dashboard\/admin\/meters$/)
  })
})
