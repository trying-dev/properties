/**
 * Chequeo del almacenamiento de medios: subir, leer, validar tipo, tamaño y contenido,
 * rechazar rutas fuera de la carpeta, registrar en la base y eliminar.
 * Usa una carpeta temporal y elimina lo que crea.
 *
 * Correr:  pnpm db:check:storage
 */
import { mkdtemp, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let pass = 0
let fail = 0
const check = (label: string, ok: boolean, detail = '') => {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`)
  ok ? pass++ : fail++
}

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)])
const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(64)])
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(64)])

async function main() {
  // La carpeta se fija antes de importar el almacenamiento, que la lee al cargarse.
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'properties-storage-'))
  process.env.STORAGE_LOCAL_DIR = tempDir

  const { prisma } = await import('+/lib/prisma')
  const { getStorage } = await import('+/lib/storage')
  const { deleteMedia, saveMedia } = await import('+/lib/storage/mediaService')

  const property = await prisma.property.findFirst({ select: { id: true } })
  if (!property) throw new Error('No hay propiedades en la base')
  const assetIds: string[] = []

  try {
    console.log('\n🗂️  Almacenamiento de medios\n')

    const image = await saveMedia({ body: png, contentType: 'image/png', visibility: 'public', propertyId: property.id })
    check('Sube una imagen PNG', image.success && image.key.startsWith(`public/properties/${property.id}/`) && image.key.endsWith('.png'))
    if (image.success) assetIds.push(image.id)

    const stored = image.success ? await getStorage().get(image.key) : null
    check('Lee el archivo guardado con su tipo', stored?.contentType === 'image/png' && stored.body.equals(png))
    check('Registra el medio en la base como IMAGE', image.success && (await prisma.mediaAsset.findUnique({ where: { id: image.id } }))?.kind === 'IMAGE')

    const video = await saveMedia({ body: mp4, contentType: 'video/mp4', visibility: 'public', propertyId: property.id })
    check('Sube un video MP4 como VIDEO con la posición siguiente', video.success && (await prisma.mediaAsset.findUnique({ where: { id: video.id } }))?.position === 1)
    if (video.success) assetIds.push(video.id)

    const proof = await saveMedia({ body: pdf, contentType: 'application/pdf', visibility: 'private' })
    check('Un comprobante PDF queda privado', proof.success && proof.key.startsWith('private/general/'))
    if (proof.success) assetIds.push(proof.id)

    const forbidden = await saveMedia({ body: Buffer.from('<script>alert(1)</script>'), contentType: 'text/html', visibility: 'public' })
    check('Rechaza un tipo no permitido', !forbidden.success)
    const disguised = await saveMedia({ body: Buffer.from('<script>alert(1)</script>'), contentType: 'image/png', visibility: 'public' })
    check('Rechaza contenido que no coincide con el tipo declarado', !disguised.success && disguised.error.includes('no corresponde'))
    const empty = await saveMedia({ body: Buffer.alloc(0), contentType: 'image/png', visibility: 'public' })
    check('Rechaza un archivo vacío', !empty.success)
    const huge = await saveMedia({ body: Buffer.concat([png, Buffer.alloc(11 * 1024 * 1024)]), contentType: 'image/png', visibility: 'public' })
    check('Rechaza una imagen de más de 10 MB', !huge.success && huge.error.includes('10 MB'))

    let traversalBlocked = false
    try {
      await getStorage().get('../../etc/passwd')
    } catch {
      traversalBlocked = true
    }
    check('Bloquea rutas que salen de la carpeta', traversalBlocked)

    if (image.success) {
      check('Eliminar borra el archivo y el registro', (await deleteMedia(image.id)) === true && (await getStorage().get(image.key)) === null && !(await prisma.mediaAsset.findUnique({ where: { id: image.id } })))
      const onDisk = await stat(path.join(tempDir, image.key)).then(() => true).catch(() => false)
      check('El archivo ya no está en disco', !onDisk)
    }
    check('Eliminar un medio inexistente devuelve falso', (await deleteMedia('no-existe')) === false)

    console.log('\n🔗 Enlaces de adjuntos\n')
    const { isAllowedAttachmentUrl } = await import('+/lib/storage/attachmentLinks')
    const folder = 'payments/pago-1'
    check('Acepta un archivo de la carpeta del propio pago', isAllowedAttachmentUrl('/api/files/private/payments/pago-1/a.png', folder))
    check('Rechaza un archivo de la carpeta de otro pago', !isAllowedAttachmentUrl('/api/files/private/payments/pago-2/a.png', folder))
    check('Rechaza rutas con ..', !isAllowedAttachmentUrl('/api/files/private/payments/pago-1/../pago-2/a.png', folder))
    check('Rechaza enlaces javascript:', !isAllowedAttachmentUrl('javascript:alert(1)', folder))
    check('Rechaza enlaces http sin cifrar', !isAllowedAttachmentUrl('http://ejemplo.com/a.pdf', folder))
    check('Acepta enlaces https externos', isAllowedAttachmentUrl('https://drive.example.com/doc.pdf', folder))
    check('Acepta comprobantes antiguos en data URL solo si se permite', isAllowedAttachmentUrl('data:image/png;base64,AAAA', folder, { allowDataUrl: true }) && !isAllowedAttachmentUrl('data:image/png;base64,AAAA', folder))
    check('Rechaza data URL de HTML', !isAllowedAttachmentUrl('data:text/html;base64,PHNjcmlwdD4=', folder, { allowDataUrl: true }))
  } finally {
    await prisma.mediaAsset.deleteMany({ where: { id: { in: assetIds } } })
    await rm(tempDir, { recursive: true, force: true })
  }

  console.log(`\n${fail === 0 ? '🎉' : '⚠️'} ${pass} correctas, ${fail} con fallas\n`)
  await prisma.$disconnect()
  process.exit(fail === 0 ? 0 : 1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
