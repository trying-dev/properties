import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

// Un solo recorrido. Cada paso depende del anterior, así que corren en serie sobre la misma base.
test.describe.serial('Pago en línea, factura y nota crédito', () => {
  test('el inquilino paga la cuota vencida con PSE', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/units')

    await page.getByText('Atrasado · 40 días de retraso').click()
    await expect(page.getByText('Pagar en línea')).toBeVisible()
    await page.getByRole('button', { name: 'PSE' }).click()

    await expect(page.getByText(/Pagado el/)).toBeVisible()
    await page.reload()
    await expect(page.getByText('Atrasado · 40 días de retraso')).toHaveCount(0)
  })

  test('el administrador factura la cuota pagada y la emite', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/invoices')
    await expect(page.getByRole('heading', { name: 'Facturas' })).toBeVisible()

    const source = page.locator('select').first()
    // El seed deja esa cuota vencida 40 días antes de hoy. La fecha se calcula igual para no depender del día de ejecución.
    const overdueDueDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toLocaleDateString('es-CO')
    const option = source.locator('option', { hasText: overdueDueDate }).filter({ hasText: '102' }).first()
    await source.selectOption(await option.getAttribute('value') as string)
    await page.getByRole('button', { name: 'Crear borrador' }).first().click()

    const row = page.locator('tbody tr').first()
    await expect(row.getByText('Borrador', { exact: true }).first()).toBeVisible()
    await row.getByRole('button', { name: 'Emitir' }).click()

    // La cuota ya estaba pagada, así que la factura sale directamente como pagada y aceptada por la DIAN simulada.
    await expect(page.locator('tbody tr').first().getByText(/FAC-\d{6}/)).toBeVisible()
    await expect(page.locator('tbody tr').first().getByText('Pagada')).toBeVisible()
    await expect(page.locator('tbody tr').first().getByText('Aceptada')).toBeVisible()
  })

  test('el documento imprimible muestra número y CUFE', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/invoices')
    await page.locator('tbody tr').first().getByRole('link', { name: 'Ver' }).click()

    await expect(page.getByRole('heading', { name: /Factura FAC-\d{6}/ })).toBeVisible()
    await expect(page.getByText(/CUFE/)).toBeVisible()
    await expect(page.getByRole('button', { name: /Imprimir/ })).toBeVisible()
  })

  test('una factura pagada se corrige con nota crédito', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/invoices')

    const row = page.locator('tbody tr').first()
    await expect(row.getByRole('button', { name: 'Anular' })).toHaveCount(0)
    await row.getByRole('button', { name: 'Nota crédito' }).click()
    await page.getByRole('textbox').last().fill('Devolución acordada con el inquilino')
    await page.getByRole('button', { name: 'Confirmar' }).click()

    await expect(page.locator('tbody tr').first().getByText(/Nota crédito NC-\d{6}/)).toBeVisible()
  })
})
