import { expect, test } from '@playwright/test'

import { accounts, login, TIBABUYES_ID } from './helpers'

const subject = 'Ruido nocturno E2E'
const response = 'Se habló con el vecino del 301 y se acordó silencio después de las 10 p. m.'

test.describe.serial('PQRS y reporte de problemas', () => {
  test('sin habilitar, el inquilino ve el aviso y no puede radicar', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/cases')
    await expect(page.getByText('Tus propiedades aún no tienen habilitados los reportes')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Radicar caso' })).toHaveCount(0)
  })

  test('el administrador habilita PQRS en las reglas de la propiedad', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto(`/dashboard/admin/properties/${TIBABUYES_ID}`)
    const toggle = page.locator('label', { hasText: 'Habilitar PQRS y reporte de problemas' }).locator('input[type="checkbox"]')
    await toggle.check()
    await page.getByRole('button', { name: 'Guardar reglas' }).click()
    await expect(page.getByText('Reglas guardadas')).toBeVisible()
  })

  test('el inquilino radica una queja y recibe su número', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/cases')
    await page.locator('label', { hasText: 'Tipo' }).locator('select').selectOption({ label: 'Queja' })
    await page.getByPlaceholder('Asunto').fill(subject)
    await page.getByPlaceholder('Describe lo ocurrido').fill('Música alta después de medianoche durante tres días.')
    await page.getByRole('button', { name: 'Radicar caso' }).click()

    const card = page.locator('article').filter({ hasText: subject })
    await expect(card).toBeVisible()
    await expect(card).toContainText(/PQRS-\d{4}-\d{4} · Queja/)
    await expect(card).toContainText('Nuevo')
  })

  test('el inquilino también reporta un problema desde la tarjeta de su unidad', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/units')
    await page.getByRole('button', { name: 'Empezar comunicación' }).first().click()
    await page.getByPlaceholder('Asunto (ej. Fuga en el baño)').fill('Fuga en el lavamanos E2E')
    await page.getByPlaceholder('Describe la novedad…').fill('Gotea el sifón del baño principal.')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await expect(page.getByText(/Reporte radicado con el número PQRS-\d{4}-\d{4}/)).toBeVisible()
  })

  test('el administrador responde y resuelve la queja', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/cases')
    const card = page.locator('article').filter({ hasText: subject })
    await expect(card).toBeVisible()
    await expect(page.locator('article').filter({ hasText: 'Fuga en el lavamanos E2E' })).toBeVisible()

    await card.getByPlaceholder('Respuesta para el inquilino').fill(response)
    await card.locator('select').selectOption({ label: 'Resuelto' })
    await card.getByRole('button', { name: 'Guardar' }).click()

    // Resuelto sale de la vista por atender y queda en la de resueltos.
    await expect(page.locator('article').filter({ hasText: subject })).toHaveCount(0)
    await page.getByRole('button', { name: 'Resuelto' }).click()
    await expect(page.locator('article').filter({ hasText: subject })).toBeVisible()
  })

  test('el inquilino ve la respuesta y el nuevo estado', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/cases')
    const card = page.locator('article').filter({ hasText: subject })
    await expect(card).toContainText('Resuelto')
    await expect(card).toContainText(response)
  })
})
