import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getDashboardMetric, isDashboardMetric } from '@/lib/admin/dashboard-metrics'

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    const authError = await requireAdmin(request)
    if (authError) return authError
  }

  try {
    const { searchParams } = new URL(request.url)
    const metric = searchParams.get('metric') || ''
    const month = searchParams.get('month')
    const year = searchParams.get('year')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const preset = searchParams.get('preset')

    if (!isDashboardMetric(metric)) {
      return NextResponse.json(
        { success: false, error: 'Invalid metric' },
        { status: 400 }
      )
    }

    const value = await getDashboardMetric(metric, month, year, from, to)

    return NextResponse.json({
      success: true,
      metric,
      preset,
      value,
    })
  } catch (error) {
    console.error('Admin dashboard metric error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dashboard metric' },
      { status: 500 }
    )
  }
}
