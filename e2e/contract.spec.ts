import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

const approvedApplicant = 'Daniel Velez Arango'
const approvedApplicantEmail = 'd.velezarango@tenant-properties.com'

// Solicitud aprobada → condiciones → envío a firma → firma en papel registrada → contrato activo.
test.describe.serial('Del contrato aprobado a la activación', () => {
  test('el administrador guarda las condiciones y envía el contrato a firma', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await page.getByText(approvedApplicant).click()
    await expect(page.getByRole('heading', { name: 'Contrato' })).toBeVisible()

    // El seed de demostración trae inicio y fin el mismo día. Se fija un plazo de un año.
    const dates = page.locator('input[type="date"]')
    const start = new Date()
    const end = new Date(start)
    end.setFullYear(end.getFullYear() + 1)
    await dates.nth(0).fill(start.toISOString().slice(0, 10))
    await dates.nth(1).fill(end.toISOString().slice(0, 10))

    await page.getByRole('button', { name: 'Guardar como borrador' }).click()
    await expect(page.getByRole('button', { name: 'Actualizar borrador' })).toBeVisible()

    await page.getByRole('button', { name: 'Enviar a firma' }).click()
    await expect(page.getByRole('button', { name: 'Registrar firma y activar' })).toBeVisible()
  })

  test('registrar la firma en papel activa el contrato', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    // El clic puede llegar antes de que la lista termine de hidratarse. Se reintenta hasta que abra el detalle.
    await expect(async () => {
      await page.getByText(approvedApplicant).click()
      await expect(page.getByRole('button', { name: 'Registrar firma y activar' })).toBeVisible({ timeout: 6_000 })
    }).toPass({ timeout: 45_000 })

    await page.getByRole('button', { name: 'Registrar firma y activar' }).click()
    await expect(page.getByRole('button', { name: 'Registrar firma y activar' })).toHaveCount(0)
    await expect(page.getByText(/Activo|Activa/).first()).toBeVisible()
  })

  test('el inquilino ve la unidad en arriendo con su primer pago', async ({ page }) => {
    await login(page, approvedApplicantEmail)
    await page.goto('/dashboard/tenant/units')
    await expect(page.getByText('Unidad 201')).toBeVisible()
    await expect(page.getByText('Estado pago actual')).toBeVisible()
  })
})
