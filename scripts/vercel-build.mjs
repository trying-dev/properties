#!/usr/bin/env node
// Build de Vercel. Cada ambiente usa su propia base (DATABASE_URL y DATABASE_AUTH_TOKEN definidos en Vercel).
// - Siempre sincroniza el schema, solo con cambios aditivos (tablas, columnas y índices nuevos).
// - Solo la rama de staging siembra datos de demostración, con TEST_MODE=yes. Producción nunca siembra.
import 'dotenv/config'
import { spawnSync } from 'node:child_process'

const run = (cmd, args, extraEnv = {}) => {
  const result = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...extraEnv } })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const vercelEnv = process.env.VERCEL_ENV ?? 'local'
const branch = process.env.VERCEL_GIT_COMMIT_REF ?? ''
const seedsDemoData = vercelEnv === 'preview' && branch === 'staging'

console.log(`🏗️  Build ${vercelEnv}${branch ? ` (rama ${branch})` : ''}${seedsDemoData ? ' con datos de demostración' : ''}`)

run('pnpm', ['exec', 'prisma', 'generate'])
if ((process.env.DATABASE_URL ?? '').startsWith('libsql://')) run('node', ['scripts/turso-push.mjs', 'current'])
if (seedsDemoData) run('pnpm', ['exec', 'tsx', 'prisma/seed/index.ts'], { TEST_MODE: 'yes' })
run('pnpm', ['exec', 'next', 'build'])
