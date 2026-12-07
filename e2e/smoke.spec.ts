import { expect, test } from '@playwright/test'

test.describe('Sin sesión', () => {
  test('la home carga y muestra unidades disponibles', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/unidades disponibles/)).toBeVisible()
    await expect(page.locator('a[href^="/units/"]').first()).toBeVisible()
  })

  test('el detalle de una unidad abre', async ({ page }) => {
    await page.goto('/')
    await page.locator('a[href^="/units/"]').first().click()
    await expect(page).toHaveURL(/\/units\//)
  })

  for (const path of ['/dashboard', '/dashboard/admin', '/dashboard/admin/payments', '/dashboard/admin/invoices', '/dashboard/tenant/units']) {
    test(`${path} redirige a quien no inició sesión`, async ({ page }) => {
      await page.goto(path)
      await expect(page).not.toHaveURL(new RegExp(`${path}$`))
    })
  }

  test('el webhook de pagos rechaza una firma inválida', async ({ request }) => {
    const response = await request.post('/api/payments/webhook', { data: { eventId: 'x' }, headers: { 'x-gateway-signature': 'falsa' } })
    expect(response.status()).toBe(401)
  })

  test('los archivos privados exigen sesión', async ({ request }) => {
    const response = await request.get('/api/files/private/general/no-existe.pdf')
    expect(response.status()).toBe(401)
  })

  test('subir archivos exige sesión', async ({ request }) => {
    const response = await request.post('/api/uploads', { multipart: { file: { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('x') } } })
    expect(response.status()).toBe(401)
  })
})
