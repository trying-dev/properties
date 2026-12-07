import { expect, test } from '@playwright/test'

import { EMPTY_DB_PORT, NO_DATA_DB_PORT } from './environment'

const empty = `http://localhost:${EMPTY_DB_PORT}`
const noData = `http://localhost:${NO_DATA_DB_PORT}`

test.describe('Base de datos sin preparar', () => {
  test('sin tablas muestra la pantalla y lista lo que falta', async ({ page }) => {
    await page.goto(`${empty}/`)
    await expect(page.getByRole('heading', { name: 'La base de datos aún no está preparada' })).toBeVisible()
    await expect(page.getByText(/Faltan \d+ tablas/)).toBeVisible()
    await expect(page.getByText(/pnpm db:push/)).toBeVisible()
  })

  test('cualquier ruta muestra la misma pantalla en lugar de romperse', async ({ page }) => {
    for (const path of ['/units/cualquiera', '/dashboard/admin', '/process/basicInformation']) {
      await page.goto(`${empty}${path}`)
      await expect(page.getByRole('heading', { name: 'La base de datos aún no está preparada' })).toBeVisible()
    }
  })

  test('con tablas pero sin usuarios pide cargar los datos iniciales', async ({ page }) => {
    await page.goto(`${noData}/`)
    await expect(page.getByRole('heading', { name: 'La base de datos aún no está preparada' })).toBeVisible()
    await expect(page.getByText(/no tiene usuarios ni propiedades/)).toBeVisible()
    await expect(page.getByText(/pnpm db:seed/)).toBeVisible()
  })

  test('no se registran errores de consulta mientras la base está sin preparar', async ({ page }) => {
    const failures: string[] = []
    page.on('response', (response) => {
      if (response.status() >= 500) failures.push(`${response.status()} ${response.url()}`)
    })
    await page.goto(`${empty}/`)
    await expect(page.getByRole('heading', { name: 'La base de datos aún no está preparada' })).toBeVisible()
    expect(failures).toEqual([])
  })
})
