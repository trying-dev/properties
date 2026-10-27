import { redirect } from 'next/navigation'

import DatabaseNotReady from '+/components/DatabaseNotReady'
import { checkDatabaseReadiness } from '+/lib/databaseReadiness'

export const dynamic = 'force-dynamic'

export default async function DatabaseNotReadyPage() {
  const readiness = await checkDatabaseReadiness()
  if (readiness.ready) redirect('/')

  return <DatabaseNotReady readiness={readiness} />
}
