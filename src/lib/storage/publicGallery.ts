import { MediaKind } from '+/generated/prisma/client'
import { prisma } from '+/lib/prisma'

// Fotos públicas subidas para una unidad, en el orden de carga. Van antes que las de catálogo del seed.
export const getUploadedUnitImageUrls = async (unitId: string): Promise<string[]> => {
  const assets = await prisma.mediaAsset.findMany({
    where: { unitId, kind: MediaKind.IMAGE, key: { startsWith: 'public/' } },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    select: { key: true },
  })
  return assets.map((asset) => `/api/files/${asset.key}`)
}
