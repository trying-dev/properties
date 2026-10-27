#!/usr/bin/env node
// Crea el schema SQLite completo en la base remota de Turso (libSQL).
// Prisma CLI no empuja a libsql://, así que se genera el SQL con migrate diff y se ejecuta con el cliente libSQL.
// Uso: node scripts/turso-push.mjs   (requiere PROD_DATABASE_URL y PROD_DATABASE_AUTH_TOKEN en .env)
import 'dotenv/config'
import { execFileSync } from 'node:child_process'
import { createClient } from '@libsql/client'

const url = process.env.PROD_DATABASE_URL
const authToken = process.env.PROD_DATABASE_AUTH_TOKEN
if (!url?.startsWith('libsql://')) throw new Error('PROD_DATABASE_URL debe ser libsql://…')
if (!authToken) throw new Error('PROD_DATABASE_AUTH_TOKEN no está definido en .env')

const sql = execFileSync(
  'npx',
  ['prisma', 'migrate', 'diff', '--from-empty', '--to-schema', 'prisma/schema.prisma', '--script'],
  { encoding: 'utf8', env: { ...process.env, DATABASE_URL: 'file:./prisma/db/dev.db' } },
)

const client = createClient({ url, authToken })
await client.executeMultiple(sql)
console.log('Schema aplicado en Turso')
client.close()
