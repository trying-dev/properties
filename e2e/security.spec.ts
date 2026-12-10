import { expect, test } from '@playwright/test'

import { accounts, dateInDays, login, rowWith, selectProperty } from './helpers'

const location = 'Cocina comunal E2E'

test.describe.serial('Dispositivos de seguridad', () => {
  test('el administrador registra un extintor con su próxima recarga', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/security')
    await page.getByRole('button', { name: 'Nuevo' }).click()

    await selectProperty(page)
    await page.locator('label', { hasText: 'Tipo' }).locator('select').selectOption({ label: 'Extintor' })
    await page.getByPlaceholder('Ej. Pasillo piso 2').fill(location)
    await page.locator('label', { hasText: 'Próxima recarga' }).locator('input').fill(dateInDays(12))
    await page.getByRole('button', { name: 'Crear' }).click()

    const row = rowWith(page, location)
    await expect(row).toBeVisible()
    await expect(row).toContainText('General')
    await expect(row.getByText('Activo', { exact: true })).toBeVisible()
    // Vence dentro de 30 días, así que la fila avisa los días que faltan.
    await expect(row.getByText(/en 1[12] d/)).toBeVisible()
  })

  test('desactivarlo lo saca del aviso de recarga', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/security')
    const row = rowWith(page, location)
    await row.getByRole('button', { name: 'Desactivar' }).click()
    await expect(row.getByText('Inactivo', { exact: true })).toBeVisible()
    await expect(row.getByText(/en \d+ d/)).toHaveCount(0)
  })

  test('eliminarlo lo quita de la lista', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/security')
    await rowWith(page, location).getByRole('button', { name: 'Eliminar' }).click()
    await expect(rowWith(page, location)).toHaveCount(0)
  })

  test('un inquilino no entra a seguridad', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/admin/security')
    await expect(page).not.toHaveURL(/\/dashboard\/admin\/security$/)
  })
})
