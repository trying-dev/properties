import { expect, test } from '@playwright/test'

import { unitIdByNumber } from './database'
import { accounts, dateInDays, login, rowWith, selectProperty, TIBABUYES_ID } from './helpers'

// Archivos mínimos y válidos. El servidor comprueba los primeros bytes, no solo el tipo declarado.
const onePixelPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const tinyPdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')

const documentName = 'Certificado de tradición E2E'
const shared: { proofUrl?: string; documentUrl?: string } = {}

test.describe.serial('Adjuntos privados y fotos públicas', () => {
  test('el inquilino sube el comprobante y lo envía', async ({ page }) => {
    await login(page, accounts.tenant)
    await page.goto('/dashboard/tenant/units')
    await page.getByRole('button', { name: /Vence pronto/ }).first().click()

    await page.getByTestId('payment-proof-input').setInputFiles({ name: 'consignacion.png', mimeType: 'image/png', buffer: onePixelPng })
    const preview = page.getByRole('img', { name: 'Comprobante' })
    await expect(preview).toBeVisible()
    shared.proofUrl = (await preview.getAttribute('src')) ?? undefined
    expect(shared.proofUrl).toMatch(/^\/api\/files\/private\/payments\/[^/]+\/[0-9a-f-]+\.png$/)

    await page.getByRole('button', { name: 'Enviar confirmación de pago' }).click()
    await expect(page.getByText(/Reportado.*esperando confirmación/)).toBeVisible()
  })

  test('el comprobante no se abre sin sesión ni con la sesión de otra persona', async ({ page, request }) => {
    expect((await request.get(shared.proofUrl as string)).status()).toBe(401)

    await login(page, accounts.owner)
    expect((await page.request.get(shared.proofUrl as string)).status()).toBe(403)
  })

  test('el administrador de la propiedad abre el comprobante', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    const response = await page.request.get(shared.proofUrl as string)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('image/png')
  })

  test('el administrador sube el PDF de un documento legal', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/documents')
    await page.getByRole('button', { name: 'Nuevo' }).click()
    await selectProperty(page)

    await page.getByTestId('document-file-input').setInputFiles({ name: 'tradicion.pdf', mimeType: 'application/pdf', buffer: tinyPdf })
    await expect(page.getByTestId('document-uploaded')).toContainText('tradicion.pdf')
    await page.locator('label', { hasText: 'Tipo' }).locator('select').selectOption({ label: 'Cert. tradición' })
    await page.getByPlaceholder('Ej. Escritura 1234 Notaría 5').fill(documentName)
    await page.locator('label', { hasText: 'Vencimiento' }).locator('input').fill(dateInDays(25))
    await page.getByRole('button', { name: 'Crear' }).click()

    const link = rowWith(page, documentName).getByRole('link', { name: `Abrir ${documentName}` })
    await expect(link).toBeVisible()
    shared.documentUrl = (await link.getAttribute('href')) ?? undefined
    expect(shared.documentUrl).toMatch(new RegExp(`^/api/files/private/documents/${TIBABUYES_ID}/`))

    const response = await page.request.get(shared.documentUrl as string)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('application/pdf')
  })

  test('el dueño de la propiedad abre el documento y el inquilino no', async ({ page, browser }) => {
    await login(page, accounts.owner)
    expect((await page.request.get(shared.documentUrl as string)).status()).toBe(200)

    const tenantContext = await browser.newContext()
    const tenantPage = await tenantContext.newPage()
    await login(tenantPage, accounts.tenant)
    expect((await tenantPage.request.get(shared.documentUrl as string)).status()).toBe(403)
    await tenantContext.close()
  })

  test('eliminar el documento borra también su archivo', async ({ page }) => {
    await login(page, accounts.propertyAdmin)
    await page.goto('/dashboard/admin/documents')
    await rowWith(page, documentName).getByRole('button', { name: 'Eliminar' }).click()
    await expect(rowWith(page, documentName)).toHaveCount(0)
    expect((await page.request.get(shared.documentUrl as string)).status()).toBe(404)
  })

  test('una foto subida a la unidad encabeza su galería pública', async ({ page, browser }) => {
    const unitId = await unitIdByNumber(TIBABUYES_ID, '101')
    await login(page, accounts.propertyAdmin)
    await page.goto(`/dashboard/admin/units/${unitId}`)

    const uploader = page.getByTestId('media-uploader')
    await uploader.locator('input[type="file"]').setInputFiles({ name: 'habitacion.png', mimeType: 'image/png', buffer: onePixelPng })
    await expect(uploader.getByTestId('media-item')).toHaveCount(1)

    const visitor = await browser.newContext()
    const visitorPage = await visitor.newPage()
    await visitorPage.goto(`/units/${unitId}`)
    const mainImage = visitorPage.locator('main img').first()
    await expect(mainImage).toHaveAttribute('src', /^\/api\/files\/public\/units\//)
    await visitor.close()
  })
})
