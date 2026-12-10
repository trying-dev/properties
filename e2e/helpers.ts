import { expect, type Page } from '@playwright/test'

import { E2E_PASSWORD } from './environment'

export const accounts = {
  admin: 'm.garciamontejo@propiedades.com',
  // Administra Casa Tibabuyes de forma directa. El super administrador (admin) también ve todas las propiedades.
  propertyAdmin: 'admin1@propiedades.com',
  tenant: 'j.perezgomez@tenant-properties.com',
  owner: 'r.gutierrezpena@owner-properties.com',
  otherOwner: 'c.montoyarios@owner-properties.com',
} as const

// Abre el modal de acceso desde el encabezado e inicia sesión.
export const login = async (page: Page, email: string) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Iniciar sesión' }).first().click()
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill(E2E_PASSWORD)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL(/\/dashboard/, { timeout: 30_000 })
}

export const expectNotAdmin = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page).not.toHaveURL(new RegExp(`${path}$`))
}

// Fecha en formato de los campos de tipo date, a cierta cantidad de días desde hoy.
export const dateInDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

// Elige la propiedad del formulario por su nombre y comprueba que la selección quedó aplicada.
export const selectProperty = async (page: Page, name = 'Casa Tibabuyes') => {
  // Etiqueta exacta. "Toda la propiedad", opción del selector de unidad, también contiene la palabra.
  const select = page.locator('label').filter({ has: page.getByText('Propiedad', { exact: true }) }).locator('select')
  await select.selectOption({ label: name })
  await expect(select.locator('option:checked')).toHaveText(name)
}

export const TIBABUYES_ID = 'case-casa-tibabuyes'

// Fila de una tabla que contiene cierto texto. Sirve para actuar sobre el registro recién creado.
export const rowWith = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text })
