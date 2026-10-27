import 'dotenv/config'
import { PrismaClient } from '+/generated/prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) throw new Error('DATABASE_URL is not configured')

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  prismaAdapter: PrismaLibSql | undefined
}

// Local usa un archivo (file:) y producción usa Turso (libsql://) con su token.
// The prisma-client generator (Prisma 7 queryCompiler) requires a driver adapter.
const adapter = globalForPrisma.prismaAdapter ?? new PrismaLibSql({ url: databaseUrl, authToken: process.env.DATABASE_AUTH_TOKEN })

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: [
      // 'query',
      'error',
      'warn',
    ],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
  globalForPrisma.prismaAdapter = adapter
}
