import { MediaKind } from '+/generated/prisma/client'

const MB = 1024 * 1024

type Rule = { kind: MediaKind; extension: string; maxBytes: number; matches: (head: Buffer) => boolean }

const startsWith = (head: Buffer, bytes: number[], offset = 0) => bytes.every((byte, index) => head[offset + index] === byte)

// El tipo declarado por el navegador no basta. Se comprueban los primeros bytes del contenido.
const rules: Record<string, Rule> = {
  'image/jpeg': { kind: MediaKind.IMAGE, extension: 'jpg', maxBytes: 10 * MB, matches: (h) => startsWith(h, [0xff, 0xd8, 0xff]) },
  'image/png': { kind: MediaKind.IMAGE, extension: 'png', maxBytes: 10 * MB, matches: (h) => startsWith(h, [0x89, 0x50, 0x4e, 0x47]) },
  'image/webp': { kind: MediaKind.IMAGE, extension: 'webp', maxBytes: 10 * MB, matches: (h) => startsWith(h, [0x52, 0x49, 0x46, 0x46]) && startsWith(h, [0x57, 0x45, 0x42, 0x50], 8) },
  'video/mp4': { kind: MediaKind.VIDEO, extension: 'mp4', maxBytes: 100 * MB, matches: (h) => startsWith(h, [0x66, 0x74, 0x79, 0x70], 4) },
  'video/webm': { kind: MediaKind.VIDEO, extension: 'webm', maxBytes: 100 * MB, matches: (h) => startsWith(h, [0x1a, 0x45, 0xdf, 0xa3]) },
  'application/pdf': { kind: MediaKind.DOCUMENT, extension: 'pdf', maxBytes: 10 * MB, matches: (h) => startsWith(h, [0x25, 0x50, 0x44, 0x46]) },
}

export type ValidatedUpload = { kind: MediaKind; extension: string }

export const validateUpload = (contentType: string, body: Buffer): { ok: true; value: ValidatedUpload } | { ok: false; error: string } => {
  const rule = rules[contentType]
  if (!rule) return { ok: false, error: 'Tipo de archivo no permitido' }
  if (body.length === 0) return { ok: false, error: 'El archivo está vacío' }
  if (body.length > rule.maxBytes) return { ok: false, error: `El archivo supera ${rule.maxBytes / MB} MB` }
  if (!rule.matches(body.subarray(0, 16))) return { ok: false, error: 'El contenido no corresponde al tipo declarado' }
  return { ok: true, value: { kind: rule.kind, extension: rule.extension } }
}
