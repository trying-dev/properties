'use client'

import { useState } from 'react'
import { MessageSquareWarning, Send } from 'lucide-react'
import { ProcessReviewStatus, ProcessReviewTargetType } from '+/generated/prisma/enums'

import { submitTenantReviewResponseAction, type ProcessReviewBundle } from '+/actions/application-review'
import { profiles, securityOptions } from '+/app/process/_/profiles'

type ReviewItem = ProcessReviewBundle['reviewItems'][number]

const sectionName: Record<string, string> = { basicInfo: 'Datos personales', security: 'Perfil y garantía' }

// Los documentos se identifican por el id del campo del formulario. Su nombre sale del perfil o la garantía que lo pide.
const documentName = (fieldId: string) => {
  const fields = [...Object.values(profiles).flatMap((profile) => profile.fields ?? []), ...securityOptions.flatMap((option) => option.fields)]
  return fields.find((field) => field.id === fieldId)?.label ?? fieldId
}

const targetName = (item: ReviewItem) =>
  item.targetType === ProcessReviewTargetType.DOCUMENT ? documentName(item.targetId) : (sectionName[item.targetId] ?? item.targetId)

// Comentarios que el inquilino puede leer: los que piden ajuste, los rechazados y los que ya respondió.
export const visibleFeedbackItems = (items: ReviewItem[]) =>
  items.filter((item) => item.adminComment && (item.status !== ProcessReviewStatus.APPROVED || item.tenantResponse))

function FeedbackItem({ processId, item, onResponded }: { processId: string; item: ReviewItem; onResponded: () => void }) {
  const [response, setResponse] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const needsResponse = item.status === ProcessReviewStatus.NEEDS_FEEDBACK

  const send = async () => {
    setIsSending(true)
    setError(null)
    const result = await submitTenantReviewResponseAction({ processId, targetType: item.targetType, targetId: item.targetId, tenantResponse: response })
    setIsSending(false)
    if (!result.success) return setError(result.error ?? 'No se pudo enviar la respuesta')
    setResponse('')
    onResponded()
  }

  return (
    <article className="space-y-2 rounded-lg border border-orange-200 bg-white p-4" data-testid="admin-feedback-item">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-900">{targetName(item)}</p>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            needsResponse ? 'bg-orange-100 text-orange-800' : item.status === ProcessReviewStatus.REJECTED ? 'bg-rose-100 text-rose-800' : 'bg-gray-100 text-gray-700'
          }`}
        >
          {needsResponse ? 'Requiere ajuste' : item.status === ProcessReviewStatus.REJECTED ? 'Rechazado' : 'Respondido, en revisión'}
        </span>
      </div>
      <p className="text-sm text-gray-700">
        <span className="font-medium">Comentario de la administración. </span>
        {item.adminComment}
      </p>
      {item.tenantResponse && (
        <p className="rounded bg-gray-50 p-2 text-sm text-gray-700">
          <span className="font-medium">Tu respuesta. </span>
          {item.tenantResponse}
        </p>
      )}
      {needsResponse && (
        <div className="space-y-2">
          <textarea
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            rows={2}
            placeholder="Cuéntale a la administración qué ajustaste"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button
            type="button"
            onClick={send}
            disabled={isSending || !response.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {isSending ? 'Enviando…' : 'Enviar respuesta'}
          </button>
        </div>
      )}
    </article>
  )
}

export default function AdminFeedbackSection({ processId, items, onResponded }: { processId: string; items: ReviewItem[]; onResponded: () => void }) {
  const visible = visibleFeedbackItems(items)
  if (visible.length === 0) return null
  const pending = visible.filter((item) => item.status === ProcessReviewStatus.NEEDS_FEEDBACK).length

  return (
    <section className="space-y-3 rounded-lg border border-orange-200 bg-orange-50/60 p-4">
      <div className="flex items-center gap-2">
        <MessageSquareWarning className="h-5 w-5 text-orange-600" />
        <h3 className="text-sm font-semibold text-gray-900">Comentarios de la administración</h3>
      </div>
      <p className="text-xs text-gray-600">
        {pending > 0
          ? `${pending} ${pending === 1 ? 'punto requiere' : 'puntos requieren'} tu respuesta. Al responder todos, la solicitud vuelve a evaluación.`
          : 'Respondiste todos los comentarios. La administración está revisando.'}
      </p>
      {visible.map((item) => (
        <FeedbackItem key={`${item.id}-${item.status}`} processId={processId} item={item} onResponded={onResponded} />
      ))}
    </section>
  )
}
