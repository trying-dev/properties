'use client'

import { useRef, useState } from 'react'
import { FileText, Trash2, Upload } from 'lucide-react'

import { deleteMediaAction, type MediaItem } from '+/actions/media'

type MediaUploaderProps = {
  propertyId?: string
  unitId?: string
  initialItems: MediaItem[]
}

const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

export default function MediaUploader({ propertyId, unitId, initialItems }: MediaUploaderProps) {
  const [items, setItems] = useState<MediaItem[]>(initialItems)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    setError(null)

    for (const file of Array.from(files)) {
      const form = new FormData()
      form.append('file', file)
      if (propertyId) form.append('propertyId', propertyId)
      if (unitId) form.append('unitId', unitId)

      const response = await fetch('/api/uploads', { method: 'POST', body: form })
      const body = (await response.json()) as { id?: string; url?: string; error?: string }
      if (!response.ok || !body.id || !body.url) {
        setError(`${file.name}. ${body.error ?? 'No se pudo subir el archivo'}`)
        continue
      }

      const kind = file.type.startsWith('video/') ? 'VIDEO' : file.type === 'application/pdf' ? 'DOCUMENT' : 'IMAGE'
      setItems((current) => [...current, { id: body.id as string, url: body.url as string, kind, contentType: file.type, size: file.size, caption: null }])
    }

    setBusy(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleDelete = async (item: MediaItem) => {
    setError(null)
    const result = await deleteMediaAction(item.id)
    if (!result.success) return setError(result.error)
    setItems((current) => current.filter((candidate) => candidate.id !== item.id))
  }

  return (
    <div className="space-y-4" data-testid="media-uploader">
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 px-4 py-6 text-sm font-semibold text-gray-600 hover:border-blue-300 hover:text-blue-600">
        <Upload className="h-5 w-5" />
        {busy ? 'Subiendo…' : 'Subir fotos, videos o PDF'}
        <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf" className="hidden" disabled={busy} onChange={(event) => handleFiles(event.target.files)} />
      </label>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">Aún no hay archivos.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50" data-testid="media-item">
              {item.kind === 'IMAGE' && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt={item.caption ?? 'Imagen de la propiedad'} className="h-32 w-full object-cover" />
              )}
              {item.kind === 'VIDEO' && <video src={item.url} controls className="h-32 w-full object-cover" />}
              {item.kind === 'DOCUMENT' && (
                <a href={item.url} target="_blank" rel="noreferrer" className="flex h-32 flex-col items-center justify-center gap-2 text-sm text-gray-700">
                  <FileText className="h-8 w-8" /> PDF
                </a>
              )}
              <div className="flex items-center justify-between px-2 py-1 text-xs text-gray-500">
                <span>{formatSize(item.size)}</span>
                <button type="button" onClick={() => handleDelete(item)} aria-label="Eliminar archivo" className="text-red-600 hover:text-red-800">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
