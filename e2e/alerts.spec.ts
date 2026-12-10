import { expect, test } from '@playwright/test'

import { countAdminNotifications } from './database'
import { CRON_SECRET } from './environment'
import { accounts, login } from './helpers'

const runCron = (request: import('@playwright/test').APIRequestContext) =>
  request.get('/api/cron/alerts', { headers: { authorization: `Bearer ${CRON_SECRET}` } })

// El seed deja en Tibabuyes un vencimiento de cada fuente dentro de los próximos 30 días.
test.describe.serial('Alertas de vencimientos', () => {
  test('la pantalla reúne las cinco fuentes, la más urgente primero', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/alerts')

    const items = page.locator('main a').filter({ hasText: 'Casa Tibabuyes' })
    for (const source of ['Póliza', 'Seguridad', 'Documento', 'Mantenimiento', 'Predial']) {
      await expect(items.filter({ hasText: `${source} ·` }).first()).toBeVisible()
    }

    // Los días restantes quedan en orden ascendente.
    const days = await items.locator('span.rounded-full').allTextContents()
    const numbers = days.map((text) => (text.includes('hoy') ? 0 : Number(text.match(/\d+/)?.[0] ?? 0) * (text.includes('venció') ? -1 : 1)))
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
  })

  test('los nombres se muestran en español y sin códigos internos', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/alerts')
    await expect(page.locator('main a').filter({ hasText: 'Seguridad · Extintor' }).first()).toBeVisible()
    await expect(page.getByText(/EXTINGUISHER|TRADITION_CERT/)).toHaveCount(0)
  })

  test('el cron avisa a los administradores una sola vez por vencimiento', async ({ request }) => {
    const first = await runCron(request)
    expect(first.status()).toBe(200)
    const firstBody = (await first.json()) as { expirations: { scanned: number; notified: number } }
    expect(firstBody.expirations.scanned).toBeGreaterThanOrEqual(5)
    expect(firstBody.expirations.notified).toBeGreaterThanOrEqual(5)

    const second = (await (await runCron(request)).json()) as { expirations: { notified: number } }
    expect(second.expirations.notified).toBe(0)

    expect(await countAdminNotifications(accounts.propertyAdmin, 'Predial por vencer')).toBeGreaterThanOrEqual(1)
    expect(await countAdminNotifications(accounts.propertyAdmin, 'Póliza por vencer')).toBeGreaterThanOrEqual(1)
  })

  test('un inquilino no entra a alertas', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/admin/alerts')
    await expect(page).not.toHaveURL(/\/dashboard\/admin\/alerts$/)
  })
})
