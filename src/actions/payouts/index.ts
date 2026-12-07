'use server'

import { revalidatePath } from 'next/cache'
import type { Prisma } from '+/generated/prisma/client'
import { auth } from '+/lib/auth'
import { getCurrentAdminScope, propertyAccessFilter, type AdminScope } from '+/lib/adminScope'
import { prisma } from '+/lib/prisma'
import {
  calculateOwnerPayoutsSafely,
  generateOwnerPayoutsForPeriod as generatePayouts,
  getAllPayouts as getPayouts,
  getOwnerPayouts as getPayoutsOfOwner,
  markPayoutPaid,
} from '+/lib/payouts/service'

const notAuthorized = { success: false as const, error: 'No autorizado' }

// El administrador solo opera sobre propiedades que gestiona.
const adminHasProperty = async (scope: AdminScope, propertyId: string) =>
  !!(await prisma.property.findFirst({ where: { id: propertyId, ...propertyAccessFilter(scope) }, select: { id: true } }))

const payoutScopeFilter = (scope: AdminScope): Prisma.OwnerPayoutWhereInput => ({
  owner: { properties: { some: { property: propertyAccessFilter(scope) } } },
})

export const calculateOwnerPayoutsAction = async (propertyId: string, period: string) => {
  const scope = await getCurrentAdminScope()
  if (!scope || !(await adminHasProperty(scope, propertyId))) return notAuthorized
  return calculateOwnerPayoutsSafely(propertyId, period)
}

// Genera o actualiza las liquidaciones de una propiedad para un periodo.
export const generateOwnerPayoutsForPeriod = async (propertyId: string, period: string) => {
  const scope = await getCurrentAdminScope()
  if (!scope || !(await adminHasProperty(scope, propertyId))) return notAuthorized

  const result = await generatePayouts(propertyId, period)
  revalidatePath('/dashboard/admin/payouts')
  revalidatePath('/dashboard/owner')
  return result
}

// Un dueño ve sus propias liquidaciones. Un administrador ve las de dueños de sus propiedades.
export const getOwnerPayouts = async (ownerId: string) => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return []

  const ownOwner = await prisma.owner.findFirst({ where: { id: ownerId, userId }, select: { id: true } })
  if (ownOwner) return getPayoutsOfOwner(ownerId)

  const scope = await getCurrentAdminScope()
  if (!scope) return []
  const visible = await prisma.owner.findFirst({ where: { id: ownerId, properties: { some: { property: propertyAccessFilter(scope) } } }, select: { id: true } })
  return visible ? getPayoutsOfOwner(ownerId) : []
}

export const getPropertiesWithOwners = async () => {
  const scope = await getCurrentAdminScope()
  if (!scope) return []
  return prisma.property.findMany({
    where: { owners: { some: { active: true } }, ...propertyAccessFilter(scope) },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  })
}

export const getAllPayouts = async () => {
  const scope = await getCurrentAdminScope()
  if (!scope) return []
  const all = await getPayouts()
  const allowed = await prisma.ownerPayout.findMany({ where: payoutScopeFilter(scope), select: { id: true } })
  const allowedIds = new Set(allowed.map((payout) => payout.id))
  return all.filter((payout) => allowedIds.has(payout.id))
}

export const markPayoutPaidAction = async (input: { payoutId: string; reference?: string }) => {
  const scope = await getCurrentAdminScope()
  if (!scope) return notAuthorized
  const visible = await prisma.ownerPayout.findFirst({ where: { id: input.payoutId, ...payoutScopeFilter(scope) }, select: { id: true } })
  if (!visible) return notAuthorized

  const result = await markPayoutPaid(input)
  revalidatePath('/dashboard/admin/payouts')
  revalidatePath('/dashboard/owner')
  return result
}
