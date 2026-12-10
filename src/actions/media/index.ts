'use server'

import { revalidatePath } from 'next/cache'

import { getCurrentAdminScope, propertyAccessFilter } from '+/lib/adminScope'
import { prisma } from '+/lib/prisma'
import { deleteMedia } from '+/lib/storage/mediaService'

export type MediaItem = { id: string; url: string; kind: 'IMAGE' | 'VIDEO' | 'DOCUMENT'; contentType: string; size: number; caption: string | null }

const toItem = (asset: { id: string; key: string; kind: MediaItem['kind']; contentType: string; size: number; caption: string | null }): MediaItem => ({
  id: asset.id,
  url: `/api/files/${asset.key}`,
  kind: asset.kind,
  contentType: asset.contentType,
  size: asset.size,
  caption: asset.caption,
})

// Medios de una propiedad que el administrador gestiona, en el orden en que se subieron.
export const getPropertyMedia = async (propertyId: string): Promise<MediaItem[]> => {
  const scope = await getCurrentAdminScope()
  if (!scope) return []

  const assets = await prisma.mediaAsset.findMany({
    where: { propertyId, property: propertyAccessFilter(scope) },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
  })
  return assets.map(toItem)
}

// Medios de una unidad cuya propiedad gestiona el administrador.
export const getUnitMedia = async (unitId: string): Promise<MediaItem[]> => {
  const scope = await getCurrentAdminScope()
  if (!scope) return []

  const assets = await prisma.mediaAsset.findMany({
    where: { unitId, unit: { property: propertyAccessFilter(scope) } },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
  })
  return assets.map(toItem)
}

export const deleteMediaAction = async (assetId: string) => {
  const scope = await getCurrentAdminScope()
  if (!scope) return { success: false as const, error: 'No autorizado' }

  const asset = await prisma.mediaAsset.findUnique({
    where: { id: assetId },
    select: { id: true, propertyId: true, unit: { select: { propertyId: true } } },
  })
  const ownerPropertyId = asset?.propertyId ?? asset?.unit?.propertyId
  if (!asset || !ownerPropertyId) return { success: false as const, error: 'Archivo no encontrado' }

  // El administrador solo elimina medios de propiedades que gestiona.
  const manages = await prisma.property.findFirst({ where: { id: ownerPropertyId, ...propertyAccessFilter(scope) }, select: { id: true } })
  if (!manages) return { success: false as const, error: 'No autorizado' }

  await deleteMedia(asset.id)
  if (asset.propertyId) revalidatePath(`/dashboard/admin/properties/${asset.propertyId}`)
  if (asset.unit) revalidatePath('/units/[id]', 'page')
  return { success: true as const }
}
