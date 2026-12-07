import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'

// Deja la base de pruebas lista antes de levantar el servidor, que debe abrirla ya preparada.
//   completa  schema y seed (la base de todos los escenarios)
//   vacia     sin ninguna tabla
//   sin-datos schema sin seed
const kind = process.argv[2] ?? 'completa'
const databases: Record<string, string> = { completa: 'e2e.db', vacia: 'e2e-empty.db', 'sin-datos': 'e2e-nodata.db' }
const database = databases[kind]
if (!database) throw new Error(`Tipo de base desconocido: ${kind}`)

for (const suffix of ['', '-journal']) rmSync(`prisma/db/${database}${suffix}`, { force: true })

// Los datos cacheados de una corrida anterior apuntan a identificadores que el nuevo seed ya no tiene.
const distDirs: Record<string, string> = { completa: '.next-e2e', vacia: '.next-e2e-empty', 'sin-datos': '.next-e2e-nodata' }
for (const cacheDir of ['cache', 'dev/cache']) rmSync(`${distDirs[kind]}/${cacheDir}`, { recursive: true, force: true })
if (kind === 'completa') rmSync('.e2e-storage', { recursive: true, force: true })

const run = (args: string[]) => execFileSync('pnpm', ['exec', ...args], { stdio: 'inherit', env: process.env })
if (kind !== 'vacia') run(['prisma', 'db', 'push', '--accept-data-loss'])
if (kind === 'completa') run(['tsx', 'prisma/seed/index.ts'])
