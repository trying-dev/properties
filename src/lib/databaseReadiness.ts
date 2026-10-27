import { prisma } from '+/lib/prisma'

export type DatabaseReadiness =
  | { ready: true }
  | { ready: false; reason: 'unreachable'; detail: string }
  | { ready: false; reason: 'missing-tables'; missingTables: string[] }
  | { ready: false; reason: 'missing-data'; detail: string }

type RuntimeModel = { dbName: string | null }

// Una vez comprobada la base lista, no se vuelve a consultar hasta reiniciar el servidor.
let confirmedReady = false

// Tablas que el schema espera, leídas del cliente Prisma generado (respeta @@map).
const expectedTables = (): string[] => {
  const models = (prisma as unknown as { _runtimeDataModel?: { models: Record<string, RuntimeModel> } })._runtimeDataModel?.models ?? {}
  return Object.entries(models).map(([name, model]) => model.dbName ?? name)
}

export const checkDatabaseReadiness = async (): Promise<DatabaseReadiness> => {
  if (confirmedReady) return { ready: true }

  try {
    const rows = await prisma.$queryRaw<{ name: string }[]>`SELECT name FROM sqlite_master WHERE type = 'table'`
    const existing = new Set(rows.map((row) => row.name))
    const missingTables = expectedTables().filter((table) => !existing.has(table))
    if (missingTables.length > 0) return { ready: false, reason: 'missing-tables', missingTables }

    // El registro público está deshabilitado, así que sin usuarios nadie puede entrar.
    const users = await prisma.user.count()
    if (users === 0) return { ready: false, reason: 'missing-data', detail: 'La base tiene las tablas pero no tiene usuarios ni propiedades.' }

    confirmedReady = true
    return { ready: true }
  } catch (error) {
    return { ready: false, reason: 'unreachable', detail: error instanceof Error ? error.message.split('\n').pop() ?? error.message : String(error) }
  }
}

// Comandos que corresponden al entorno según la URL de la base.
export const preparationCommands = () => {
  const isProduction = (process.env.DATABASE_URL ?? '').startsWith('libsql://')
  return isProduction ? ['pnpm db:prod:push', 'pnpm db:prod:seed'] : ['pnpm db:push', 'pnpm db:seed']
}

export const describeMissing = (readiness: Exclude<DatabaseReadiness, { ready: true }>): string => {
  if (readiness.reason === 'missing-tables') return `Faltan ${readiness.missingTables.length} tablas: ${readiness.missingTables.join(', ')}.`
  if (readiness.reason === 'missing-data') return readiness.detail
  return `No se pudo conectar con la base de datos. ${readiness.detail}`
}
