import { expect, test } from '@playwright/test'

import { accounts, login, selectProperty } from './helpers'

const serial = 'E2E-AGUA-001'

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

    await expect(page.getByText(serial)).toBeVisible()
  })

  test('descubrir panel de lecturas', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/meters')
    const card = page.locator('div, li, article').filter({ hasText: serial }).last()
    await card.getByRole('button', { name: 'Lecturas' }).click()
    await page.waitForTimeout(800)
    console.log('PANEL', JSON.stringify(await page.locator('main label, main input, main button, main th').evaluateAll((els) => els.map((e) => e.tagName[0] + ':' + ((e as HTMLInputElement).placeholder || e.textContent || '').trim().slice(0, 26)))).slice(0, 900))
    await page.screenshot({ path: '/private/tmp/claude-501/-Users-rev-dev-properties/ae245e31-9017-4df6-a461-a1759af85406/scratchpad/mod-meter-panel.png', fullPage: true })
  })
})
