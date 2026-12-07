import { NextRequest, NextResponse } from 'next/server'
import { isCronRequestAuthorized } from '+/lib/cronAuth'
import { generateMonthlyPaymentsForActiveContracts } from '+/lib/payments/monthly'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const startedAt = Date.now()
  console.log('[cron] payments start')
  if (!isCronRequestAuthorized(request.headers.get('authorization'))) {
    console.warn('[cron] payments unauthorized')
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const result = await generateMonthlyPaymentsForActiveContracts()
  const durationMs = Date.now() - startedAt
  console.log(`[cron] payments done created=${result.created} skipped=${result.skipped} ms=${durationMs}`)
  return NextResponse.json(result)
}
