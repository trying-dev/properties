import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

const applicantEmail = 'l.torresdiaz@tenant-properties.com'
const applicantName = 'Laura Torres Diaz'

// La información básica se guarda con un retraso (autoguardado) y es ahí donde se crea el proceso. Se espera la respuesta del servidor antes de avanzar.
const fillStepWithSampleData = async (page: import('@playwright/test').Page) => {
  const saved = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().includes('/process/'))
  await page.getByRole('button', { name: 'Datos de prueba' }).click()
  await saved
}

test.describe.serial('Solicitud de arriendo del inquilino', () => {
  test('el inquilino completa el asistente y envía la solicitud', async ({ page }) => {
    await login(page, applicantEmail)
    await page.goto('/')
    await page.getByText('Casa Gaitana').first().click()
    await page.getByRole('button', { name: 'Reservar' }).first().click()

    await page.waitForURL(/process\/profile/)
    await page.getByRole('button', { name: /Empleado Formal/ }).click()

    await page.waitForURL(/process\/basicInformation/)
    await fillStepWithSampleData(page)
    await page.getByRole('button', { name: 'Continuar' }).click()

    await page.waitForURL(/process\/complementInfo/)
    await page.getByRole('button', { name: 'Datos de prueba' }).click()
    await page.getByRole('button', { name: 'Continuar' }).click()

    await page.waitForURL(/process\/security/)
    await page.getByRole('button', { name: /Póliza de Arrendamiento/ }).click()
    await page.getByRole('button', { name: 'Enviar Solicitud' }).click()

    await expect(page).not.toHaveURL(/process\/security/)
  })

  test('el administrador recibe la solicitud en su lista', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await expect(page.getByText(applicantName)).toBeVisible()
    await expect(page.getByText('Casa Gaitana').first()).toBeVisible()
  })

  test('el administrador pide una corrección y la solicitud queda esperando respuesta', async ({ page }) => {
    await login(page, accounts.admin)
    await page.goto('/dashboard/admin/applications')
    await page.getByText(applicantName).click()
    await expect(page.getByRole('heading', { name: 'Detalle de aplicación' })).toBeVisible()

    // Sin observaciones el botón de correcciones está deshabilitado.
    await expect(page.getByRole('button', { name: 'Solicitar correcciones' })).toBeDisabled()

    await page.getByRole('button', { name: 'Pedir corrección de Datos personales' }).click()
    await page.getByPlaceholder('Explica al inquilino qué debe corregir…').fill('El número de documento no coincide con la cédula')
    await page.getByRole('button', { name: 'Guardar corrección' }).click()
    await expect(page.getByText(/1 con observaciones/)).toBeVisible()

    await page.getByRole('button', { name: 'Solicitar correcciones' }).click()
    await page.getByPlaceholder(/Mensaje para el inquilino/).fill('Revisa tu documento y vuelve a enviar')
    await page.getByRole('button', { name: 'Enviar solicitud' }).click()

    await page.goto('/dashboard/admin/applications')
    await expect(page.getByRole('link', { name: new RegExp(`${applicantName}.*Esperando respuesta`, 's') })).toBeVisible()
  })

  test('el inquilino ve su solicitud y el comentario de la corrección', async ({ page }) => {
    await login(page, applicantEmail)
    await page.goto('/dashboard/tenant/processes')

    // Al entrar aparece un aviso con el mensaje del administrador.
    await expect(page.getByText('Tu solicitud requiere ajustes')).toBeVisible()
    await expect(page.getByText('Revisa tu documento y vuelve a enviar')).toBeVisible()

    // Queda esperando la respuesta del inquilino, que puede continuar el proceso.
    // Pendiente de producto. El comentario puesto sobre la sección no se muestra al inquilino, solo el mensaje general.
    await page.getByRole('button', { name: 'Revisar solicitud' }).click()
    await expect(page.getByText('Esperando feedback')).toBeVisible()
    await expect(page.getByText('Continuar', { exact: true })).toBeVisible()
  })
})
