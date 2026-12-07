import { NextResponse } from 'next/server'

import { auth } from '+/lib/auth'
import { getStorage } from '+/lib/storage'

export const dynamic = 'force-dynamic'

// Sirve archivos del almacenamiento. Lo público se entrega a cualquiera y lo privado exige sesión.
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key: segments } = await params
  const key = segments.join('/')

  if (!key.startsWith('public/')) {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  let file
  try {
    file = await getStorage().get(key)
  } catch {
    return NextResponse.json({ error: 'Clave inválida' }, { status: 400 })
  }
  if (!file) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

  return new NextResponse(new Uint8Array(file.body), {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': key.startsWith('public/') ? 'public, max-age=31536000, immutable' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
