import { createClient } from '@libsql/client'

// Acceso directo a la base de pruebas para preparar situaciones que la interfaz no permite, como el paso del tiempo.
const withDatabase = async <T>(task: (client: ReturnType<typeof createClient>) => Promise<T>) => {
  const client = createClient({ url: 'file:./prisma/db/e2e.db' })
  try {
    return await task(client)
  } finally {
    client.close()
  }
}

// Prisma guarda las fechas en SQLite como texto ISO con zona.
const isoDaysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().replace('Z', '+00:00')

const tenantProcessFilter = `tenantId IN (SELECT t.id FROM tenants t JOIN users u ON u.id = t.userId WHERE u.email = ?)`

export const ageApplication = (tenantEmail: string, days: number) =>
  withDatabase((client) => client.execute({ sql: `UPDATE processes SET updatedAt = ? WHERE ${tenantProcessFilter}`, args: [isoDaysAgo(days), tenantEmail] }))

export const applicationStatus = (tenantEmail: string) =>
  withDatabase(async (client) => {
    const result = await client.execute({ sql: `SELECT status FROM processes WHERE ${tenantProcessFilter}`, args: [tenantEmail] })
    return result.rows[0]?.status as string | undefined
  })

export const countTenantNotifications = (tenantEmail: string, titleFragment: string) =>
  withDatabase(async (client) => {
    const result = await client.execute({ sql: `SELECT COUNT(*) AS total FROM notifications WHERE ${tenantProcessFilter} AND title LIKE ?`, args: [tenantEmail, `%${titleFragment}%`] })
    return Number(result.rows[0]?.total ?? 0)
  })

export const countAdminNotifications = (adminEmail: string, titleFragment: string) =>
  withDatabase(async (client) => {
    const result = await client.execute({
      sql: `SELECT COUNT(*) AS total FROM notifications WHERE adminId IN (SELECT a.id FROM admins a JOIN users u ON u.id = a.userId WHERE u.email = ?) AND title LIKE ?`,
      args: [adminEmail, `%${titleFragment}%`],
    })
    return Number(result.rows[0]?.total ?? 0)
  })

export const unitIdByNumber = (propertyId: string, unitNumber: string) =>
  withDatabase(async (client) => {
    const result = await client.execute({ sql: `SELECT id FROM units WHERE propertyId = ? AND unitNumber = ?`, args: [propertyId, unitNumber] })
    const id = result.rows[0]?.id as string | undefined
    if (!id) throw new Error(`No existe la unidad ${unitNumber}`)
    return id
  })
