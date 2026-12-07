import { expect, test, type Page } from '@playwright/test'

import { accounts, login } from './helpers'

const scheduleInspection = async (page: Page, type: 'Periódica' | 'Recepción', notes: string) => {
  await page.getByRole('button', { name: 'Nueva inspección' }).click()
  const unit = page.locator('label', { hasText: 'Unidad' }).locator('select')
  await unit.selectOption({ label: 'Casa Tibabuyes · 101' })
  await expect(unit.locator('option:checked')).toHaveText('Casa Tibabuyes · 101')
  await page.locator('label', { hasText: 'Tipo' }).locator('select').selectOption({ label: type })
  await page.locator('label', { hasText: 'Notas' }).locator('input').fill(notes)
  await page.getByRole('button', { name: 'Crear' }).click()
}

test.describe.serial('Inspecciones de la unidad', () => {
  test('el administrador programa una inspección periódica', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/inspections')
    await scheduleInspection(page, 'Periódica', 'Revisión E2E de humedades')

    await expect(page.getByText(/1 programada/)).toBeVisible()
    const row = page.locator('tbody tr', { hasText: 'Programada' })
    await expect(row).toHaveCount(1)
    await expect(row.getByText('Periódica')).toBeVisible()
  })

  test('completarla registra estado, porcentaje y hallazgos críticos', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/inspections')

    const row = page.locator('tbody tr', { hasText: 'Programada' })
    await row.getByRole('button', { name: 'Completar' }).click()
    await row.locator('select').selectOption({ label: 'Regular' })
    await row.locator('label', { hasText: '%' }).locator('input').fill('68')
    await row.locator('label', { hasText: 'Críticos' }).locator('input').fill('3')
    await row.getByRole('button', { name: 'Guardar' }).click()

    await expect(page.getByText(/0 programada/)).toBeVisible()
    const done = page.locator('tbody tr', { hasText: '68%' })
    await expect(done.getByText('Terminada')).toBeVisible()
    await expect(done.getByText('Regular')).toBeVisible()
    await expect(done.getByText('3')).toBeVisible()
  })

  test('cancelar una inspección programada la deja cancelada', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/inspections')
    await scheduleInspection(page, 'Recepción', 'Se cancela en la prueba')

    const row = page.locator('tbody tr', { hasText: 'Programada' })
    await expect(row).toHaveCount(1)
    await row.getByRole('button', { name: 'Cancelar' }).click()

    await expect(page.getByText(/0 programada/)).toBeVisible()
    await expect(page.locator('tbody tr', { hasText: 'Cancelada' })).toHaveCount(1)
  })

  test('un inquilino no entra a inspecciones', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/admin/inspections')
    await expect(page).not.toHaveURL(/\/dashboard\/admin\/inspections$/)
  })
})
