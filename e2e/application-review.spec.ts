import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

const evaluated = 'Mateo Castano Bernal'
const toReject = 'Isabela Montoya Salazar'

test.describe.serial('Revisión de solicitudes por el administrador', () => {
  test('la lista muestra las solicitudes por estado', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await expect(page.getByRole('heading', { name: 'Aplicaciones' }).first()).toBeVisible()
    await expect(page.getByText(evaluated)).toBeVisible()
    await expect(page.getByText('En evaluación').first()).toBeVisible()
  })

  test('aprobar una solicitud en evaluación la deja lista para el contrato', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await page.getByText(evaluated).click()

    await page.getByRole('button', { name: 'Aprobar', exact: true }).click()
    await page.getByPlaceholder(/Condiciones de aprobación/).fill('Depósito de 2 meses antes de la entrega de llaves')
    await page.getByRole('button', { name: 'Aprobar', exact: true }).last().click()

    await expect(page.getByText('Solicitud aprobada')).toBeVisible()
    await expect(page.getByText(/Depósito de 2 meses antes de la entrega de llaves/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Contrato' })).toBeVisible()
  })

  test('rechazar una solicitud la saca de las pendientes', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await page.getByText(toReject).click()

    await page.getByRole('button', { name: 'Rechazar', exact: true }).click()
    await page.getByPlaceholder(/Motivo del rechazo/).fill('Ingresos insuficientes para el canon')
    await page.getByRole('button', { name: 'Rechazar', exact: true }).last().click()

    await expect(page.getByText('Rechazado', { exact: true }).first()).toBeVisible()
    await page.goto('/dashboard/admin/applications')
    await expect(page.getByText(toReject)).toHaveCount(0)
  })
})
