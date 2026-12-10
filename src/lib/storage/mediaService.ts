import { randomUUID } from 'node:crypto'

import { prisma } from '+/lib/prisma'
import { getStorage } from '+/lib/storage'
import { validateUpload } from '+/lib/storage/validation'

export type Visibility = 'public' | 'private'

type SaveMediaInput = {
  body: Buffer
  contentType: string
  visibility: Visibility
  uploadedById?: string
  propertyId?: string
  unitId?: string
  caption?: string
  // Carpeta dentro de la visibilidad. Sin ella se deduce de la unidad o la propiedad.
  folder?: string
}

export type SaveMediaResult = { success: true; id: string; key: string; url: string } | { success: false; error: string }

export const saveMedia = async (input: SaveMediaInput): Promise<SaveMediaResult> => {
  const validation = validateUpload(input.contentType, input.body)
  if (!validation.ok) return { success: false, error: validation.error }

  const scope = input.folder ?? (input.unitId ? `units/${input.unitId}` : input.propertyId ? `properties/${input.propertyId}` : 'general')
  const key = `${input.visibility}/${scope}/${randomUUID()}.${validation.value.extension}`

  const storage = getStorage()
  const stored = await storage.put({ key, body: input.body, contentType: input.contentType })

  const position = input.propertyId || input.unitId ? await prisma.mediaAsset.count({ where: { propertyId: input.propertyId, unitId: input.unitId } }) : 0
  try {
    const asset = await prisma.mediaAsset.create({
      data: {
        key,
        kind: validation.value.kind,
        contentType: input.contentType,
        size: input.body.length,
        position,
        caption: input.caption,
        propertyId: input.propertyId,
        unitId: input.unitId,
        uploadedById: input.uploadedById,
      },
    })
    return { success: true, id: asset.id, key, url: stored.url }
  } catch (error) {
    // Sin registro en la base el archivo quedaría huérfano.
    await storage.remove(key)
    throw error
  }
}

export const deleteMedia = async (assetId: string) => {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId }, select: { id: true, key: true } })
  if (!asset) return false
  await getStorage().remove(asset.key)
  await prisma.mediaAsset.delete({ where: { id: asset.id } })
  return true
}
