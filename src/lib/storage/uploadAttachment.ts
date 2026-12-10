// Sube un archivo desde el navegador a /api/uploads. Los campos indican a qué registro pertenece.
export type UploadFields = { purpose?: 'payment-proof' | 'property-document'; paymentId?: string; propertyId?: string; unitId?: string }

export type UploadedAttachment = { ok: true; url: string; contentType: string } | { ok: false; error: string }

export const uploadAttachment = async (file: File, fields: UploadFields): Promise<UploadedAttachment> => {
  const form = new FormData()
  form.append('file', file)
  for (const [name, value] of Object.entries(fields)) if (value) form.append(name, value)

  try {
    const response = await fetch('/api/uploads', { method: 'POST', body: form })
    const body = (await response.json()) as { url?: string; error?: string }
    if (!response.ok || !body.url) return { ok: false, error: body.error ?? 'No se pudo subir el archivo' }
    return { ok: true, url: body.url, contentType: file.type }
  } catch {
    return { ok: false, error: 'No se pudo subir el archivo. Revisa la conexión.' }
  }
}

export const isImageAttachment = (url?: string | null) => Boolean(url && (url.startsWith('data:image') || /\.(png|jpe?g|webp|gif)$/i.test(url)))
