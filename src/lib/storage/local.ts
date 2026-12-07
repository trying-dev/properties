import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { StorageProvider } from './types'

const ROOT = path.resolve(process.env.STORAGE_LOCAL_DIR ?? 'storage')
const META_SUFFIX = '.meta'

// Resuelve la clave dentro de la carpeta raíz y rechaza cualquier intento de salir de ella.
const resolveSafe = (key: string) => {
  const target = path.resolve(ROOT, key)
  if (target !== ROOT && !target.startsWith(`${ROOT}${path.sep}`)) throw new Error('Clave de archivo inválida')
  return target
}

export const localStorageProvider: StorageProvider = {
  name: 'local',

  async put({ key, body, contentType }) {
    const target = resolveSafe(key)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, body)
    await writeFile(`${target}${META_SUFFIX}`, contentType)
    return { key, url: this.urlFor(key) }
  },

  async get(key) {
    const target = resolveSafe(key)
    try {
      const [body, contentType] = await Promise.all([readFile(target), readFile(`${target}${META_SUFFIX}`, 'utf8')])
      return { body, contentType }
    } catch {
      return null
    }
  },

  async remove(key) {
    const target = resolveSafe(key)
    await Promise.all([rm(target, { force: true }), rm(`${target}${META_SUFFIX}`, { force: true })])
  },

  urlFor: (key) => `/api/files/${key}`,
}
