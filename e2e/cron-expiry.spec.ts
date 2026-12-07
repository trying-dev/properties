import { expect, test } from '@playwright/test'

import { ageApplication, applicationStatus, countTenantNotifications } from './database'
import { CRON_SECRET } from './environment'
import { accounts, login } from './helpers'

// Valentina quedó en progreso y Santiago esperando respuesta, ambos con actividad de hoy.
const staleApplicant = { name: 'Valentina Ospina Rey', email: 'v.ospinarey@tenant-properties.com' }
const recentApplicant = 'Santiago Herrera Duque'

const runExpiryCron = (request: import('@playwright/test').APIRequestContext, headers: Record<string, string> = {}) =>
  request.get('/api/cron/alerts', { headers })

test.describe.serial('Cancelación de solicitudes sin definición a los 14 días', () => {
  test('el cron rechaza llamadas sin el secreto', async ({ request }) => {
    expect((await runExpiryCron(request)).status()).toBe(401)
    expect((await runExpiryCron(request, { authorization: 'Bearer incorrecto' })).status()).toBe(401)
  })

  test('una solicitud sin actividad por más de 14 días se cancela y la reciente se conserva', async ({ page, request }) => {
    await ageApplication(staleApplicant.email, 15)

    const response = await runExpiryCron(request, { authorization: `Bearer ${CRON_SECRET}` })
    expect(response.status()).toBe(200)
    const body = (await response.json()) as { applications: { closed: number } }
    expect(body.applications.closed).toBeGreaterThanOrEqual(1)

    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await expect(page.getByText(recentApplicant)).toBeVisible()
    await expect(page.getByText(staleApplicant.name)).toHaveCount(0)
  })

  test('la solicitud queda cancelada en la base y el inquilino fue avisado', async () => {
    expect(await applicationStatus(staleApplicant.email)).toBe('CANCELLED')
    expect(await countTenantNotifications(staleApplicant.email, 'cancelada')).toBeGreaterThanOrEqual(1)
  })

  test('ejecutar el cron otra vez no cancela nada más', async ({ request }) => {
    const response = await runExpiryCron(request, { authorization: `Bearer ${CRON_SECRET}` })
    const body = (await response.json()) as { applications: { closed: number } }
    expect(body.applications.closed).toBe(0)
  })
})
