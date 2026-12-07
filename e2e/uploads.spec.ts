import { expect, test } from '@playwright/test'

import { accounts, login } from './helpers'

// PNG de 1x1 píxel, válido de verdad. El servidor comprueba el contenido, no solo el tipo declarado.
const onePixelPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

const openTibabuyes = async (page: import('@playwright/test').Page) => {
  await page.goto('/dashboard/admin/properties')
  // El clic puede llegar antes de que la lista termine de cargar. Se reintenta hasta que abra la propiedad.
  await expect(async () => {
    await page.getByText('Casa Tibabuyes').first().click()
    await expect(page.getByRole('heading', { name: 'Fotos, videos y documentos' })).toBeVisible({ timeout: 6_000 })
  }).toPass({ timeout: 45_000 })
}

test.describe.serial('Subida de archivos desde la interfaz', () => {
  test('el administrador sube una imagen y queda guardada', async ({ page }) => {
    await login(page, accounts.admin)
    await openTibabuyes(page)

    const uploader = page.getByTestId('media-uploader')
    await uploader.locator('input[type="file"]').setInputFiles({ name: 'fachada.png', mimeType: 'image/png', buffer: onePixelPng })
    await expect(uploader.getByTestId('media-item')).toHaveCount(1)

    await page.reload()
    await expect(page.getByTestId('media-item')).toHaveCount(1)
    const image = page.getByTestId('media-item').locator('img')
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
  })

  test('la imagen subida es pública para cualquier visitante', async ({ page, request }) => {
    await login(page, accounts.admin)
    await openTibabuyes(page)
    const source = await page.getByTestId('media-item').locator('img').getAttribute('src')
    expect(source).toMatch(/^\/api\/files\/public\/properties\//)

    const anonymous = await request.get(source as string)
    expect(anonymous.status()).toBe(200)
    expect(anonymous.headers()['content-type']).toBe('image/png')
  })

  test('un archivo que no es lo que dice ser se rechaza con un mensaje', async ({ page }) => {
    await login(page, accounts.admin)
    await openTibabuyes(page)

    const uploader = page.getByTestId('media-uploader')
    const before = await uploader.getByTestId('media-item').count()
    await uploader.locator('input[type="file"]').setInputFiles({ name: 'falsa.png', mimeType: 'image/png', buffer: Buffer.from('<script>alert(1)</script>') })
    await expect(page.getByText(/no corresponde al tipo declarado/)).toBeVisible()
    await expect(uploader.getByTestId('media-item')).toHaveCount(before)
  })

  test('un inquilino no puede subir medios a una propiedad', async ({ page }) => {
    await login(page, accounts.admin)
    await openTibabuyes(page)
    const propertyId = page.url().split('/').pop() as string

    const tenantPage = await page.context().browser()!.newPage()
    await login(tenantPage, accounts.tenant)
    const response = await tenantPage.request.post('/api/uploads', {
      multipart: { file: { name: 'x.png', mimeType: 'image/png', buffer: onePixelPng }, propertyId },
    })
    expect(response.status()).toBe(403)
    await tenantPage.close()
  })

  test('el administrador elimina la imagen y deja de estar disponible', async ({ page, request }) => {
    await login(page, accounts.admin)
    await openTibabuyes(page)

    const source = await page.getByTestId('media-item').locator('img').first().getAttribute('src')
    await page.getByRole('button', { name: 'Eliminar archivo' }).first().click()
    await expect(page.getByTestId('media-item')).toHaveCount(0)

    expect((await request.get(source as string)).status()).toBe(404)
  })
})
