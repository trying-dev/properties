import { testMode } from '+/lib/testMode'

import { localStorageProvider } from './local'
import { s3StorageProvider } from './s3'
import type { StorageProvider } from './types'

const providers: Record<string, StorageProvider> = { local: localStorageProvider, s3: s3StorageProvider }

export const getStorage = (): StorageProvider => {
  const name = process.env.STORAGE_PROVIDER || (testMode.localFileStorage ? 'local' : undefined)
  if (!name) throw new Error('Falta STORAGE_PROVIDER. El almacenamiento local solo se usa con TEST_MODE=yes')
  if (name === 'local' && !testMode.localFileStorage) throw new Error('El almacenamiento local requiere TEST_MODE=yes')
  const provider = providers[name]
  if (!provider) throw new Error(`STORAGE_PROVIDER desconocido: ${name}`)
  return provider
}

export type { StorageProvider, StoredFile } from './types'
