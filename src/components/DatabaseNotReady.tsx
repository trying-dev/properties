import { Database } from 'lucide-react'

import { describeMissing, preparationCommands, type DatabaseReadiness } from '+/lib/databaseReadiness'

type Props = { readiness: Exclude<DatabaseReadiness, { ready: true }> }

const DatabaseNotReady = ({ readiness }: Props) => {
  const commands = preparationCommands()

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <section className="w-full max-w-xl rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <Database className="mb-4 h-10 w-10 text-gray-700" />
        <h1 className="text-2xl font-semibold text-gray-900">La base de datos aún no está preparada</h1>
        <p className="mt-3 text-gray-600">Por favor tómate el tiempo de prepararla. Lo que falta es lo siguiente.</p>

        <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{describeMissing(readiness)}</p>

        {readiness.reason !== 'unreachable' && (
          <>
            <p className="mt-6 text-sm text-gray-600">Para prepararla se ejecutan estos comandos, en este orden.</p>
            <pre className="mt-2 rounded-lg bg-gray-900 p-4 text-sm text-gray-100">{commands.join('\n')}</pre>
          </>
        )}
        {readiness.reason === 'unreachable' && (
          <p className="mt-6 text-sm text-gray-600">Conviene revisar DATABASE_URL y DATABASE_AUTH_TOKEN.</p>
        )}
      </section>
    </main>
  )
}

export default DatabaseNotReady
