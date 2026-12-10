import { expect, test } from '@playwright/test'

import { accounts, dateInDays, login, rowWith, selectProperty } from './helpers'

const policyNumber = 'POL-E2E-0001'

test.describe.serial('Pólizas de seguro', () => {
  test('el administrador registra una póliza que vence pronto', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/insurance')
    await page.getByRole('button', { name: 'Nueva' }).click()

    await selectProperty(page)
    await page.getByPlaceholder('Ej. Sura').fill('Aseguradora E2E')
    await page.locator('label', { hasText: 'Nº de póliza' }).locator('input').fill(policyNumber)
    await page.locator('label', { hasText: 'Valor asegurado' }).locator('input').fill('250000000')
    await page.locator('label', { hasText: 'Inicio vigencia' }).locator('input').fill(dateInDays(-340))
    await page.locator('label', { hasText: 'Fin vigencia' }).locator('input').fill(dateInDays(20))
    await page.getByRole('button', { name: 'Crear' }).click()

    const row = rowWith(page, policyNumber)
    await expect(row).toBeVisible()
    await expect(row).toContainText('$250.000.000')
    await expect(row.getByText('Vigente', { exact: true })).toBeVisible()
    await expect(row.getByText(/en (19|20) d/)).toBeVisible()
  })

  test('la póliza aparece en alertas y vencimientos', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/alerts')
    await expect(page.getByRole('link').filter({ hasText: policyNumber })).toBeVisible()
  })

  test('marcarla vencida cambia su estado y la saca de alertas', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/insurance')
    const row = rowWith(page, policyNumber)
    await row.getByRole('button', { name: 'Marcar vencida' }).click()
    await expect(row.getByText('Vencida', { exact: true })).toBeVisible()

    await page.goto('/dashboard/admin/alerts')
    await expect(page.getByRole('heading', { name: 'Alertas y vencimientos' })).toBeVisible()
    await expect(page.getByRole('link').filter({ hasText: policyNumber })).toHaveCount(0)
  })

  test('eliminarla la quita de la lista', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/insurance')
    await rowWith(page, policyNumber).getByRole('button', { name: 'Eliminar' }).click()
    await expect(rowWith(page, policyNumber)).toHaveCount(0)
  })
})
