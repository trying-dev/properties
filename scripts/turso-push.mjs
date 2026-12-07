#!/usr/bin/env node
// Sincroniza el schema de Prisma con la base remota de Turso (libSQL). Se puede repetir sin riesgo.
// Prisma CLI no empuja a libsql://, así que se genera el SQL con migrate diff y se aplica con el cliente libSQL.
// - Crea las tablas que faltan.
// - Agrega las columnas nuevas de tablas que ya existen (si son opcionales o tienen valor por defecto).
// - Crea los índices que faltan.
// No borra ni modifica columnas existentes. Esos cambios se avisan al final para hacerlos a mano.
// Uso: node scripts/turso-push.mjs <staging|prod|current>
//   staging y prod leen STAGING_* o PROD_* del .env. current usa DATABASE_URL y DATABASE_AUTH_TOKEN (el build de Vercel).
import 'dotenv/config'
import { execFileSync } from 'node:child_process'
import { createClient } from '@libsql/client'

const environment = process.argv[2]
const prefix = { staging: 'STAGING', prod: 'PROD' }[environment]
if (!prefix && environment !== 'current') throw new Error('Uso: node scripts/turso-push.mjs <staging|prod|current>')

const url = prefix ? process.env[`${prefix}_DATABASE_URL`] : process.env.DATABASE_URL
const authToken = prefix ? process.env[`${prefix}_DATABASE_AUTH_TOKEN`] : process.env.DATABASE_AUTH_TOKEN
if (!url?.startsWith('libsql://') && !url?.startsWith('file:')) throw new Error('La URL de la base debe ser libsql://… (o file: para pruebas)')
if (url.startsWith('libsql://') && !authToken) throw new Error('Falta el token de autenticación de la base')

const sql = execFileSync(
  'pnpm',
  ['exec', 'prisma', 'migrate', 'diff', '--from-empty', '--to-schema', 'prisma/schema.prisma', '--script'],
  { encoding: 'utf8', env: { ...process.env, DATABASE_URL: 'file:./prisma/db/dev.db' } },
)

const statements = sql
  .split(/;\s*\n/)
  .map((statement) => statement.replace(/^(\s*--[^\n]*\n)+/g, '').trim())
  .filter(Boolean)

const client = createClient({ url, authToken })

const existingTables = new Set((await client.execute("SELECT name FROM sqlite_master WHERE type = 'table'")).rows.map((row) => String(row.name)))
const existingIndexes = new Set((await client.execute("SELECT name FROM sqlite_master WHERE type = 'index'")).rows.map((row) => String(row.name)))

const created = []
const addedColumns = []
const addedIndexes = []
const manual = []

for (const statement of statements) {
  const table = statement.match(/^CREATE TABLE "([^"]+)"/)
  const index = statement.match(/^CREATE (?:UNIQUE )?INDEX "([^"]+)"/)

  if (table) {
    const name = table[1]
    if (!existingTables.has(name)) {
      await client.execute(statement)
      created.push(name)
      continue
    }

    // La tabla existe. Se agregan las columnas que le falten.
    const present = new Set((await client.execute(`PRAGMA table_info("${name}")`)).rows.map((row) => String(row.name)))
    const body = statement.slice(statement.indexOf('(') + 1, statement.lastIndexOf(')'))
    for (const raw of body.split('\n')) {
      const line = raw.trim().replace(/,$/, '')
      const column = line.match(/^"([^"]+)"\s/)
      if (!column || present.has(column[1])) continue

      const definition = line.replace(/\s+PRIMARY KEY/, '')
      if (/NOT NULL/.test(definition) && !/DEFAULT/.test(definition)) {
        manual.push(`${name}.${column[1]} es obligatoria y sin valor por defecto`)
        continue
      }
      await client.execute(`ALTER TABLE "${name}" ADD COLUMN ${definition}`)
      addedColumns.push(`${name}.${column[1]}`)
    }
  } else if (index) {
    if (existingIndexes.has(index[1])) continue
    await client.execute(statement)
    addedIndexes.push(index[1])
  }
}

console.log(`Tablas creadas ${created.length}${created.length ? `: ${created.join(', ')}` : ''}`)
console.log(`Columnas agregadas ${addedColumns.length}${addedColumns.length ? `: ${addedColumns.join(', ')}` : ''}`)
console.log(`Índices creados ${addedIndexes.length}`)
if (manual.length) console.warn(`Requieren cambio manual:\n - ${manual.join('\n - ')}`)
client.close()
