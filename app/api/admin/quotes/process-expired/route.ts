import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { processExpiredQuotes, getExpirationStatistics, getQuotesRequiringAttention } from '@/lib/services/quote-expiration-service'

/**
 * GET: Get expiration statistics and quotes requiring attention
 */
export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    switch (action) {
      case 'stats':
        const stats = await getExpirationStatistics()
        return NextResponse.json({
          success: true,
          data: stats
        })

      case 'attention':
        const limit = parseInt(searchParams.get('limit') || '20')
        const quotes = await getQuotesRequiringAttention(limit)
        return NextResponse.json({
          success: true,
          data: quotes,
          count: quotes.length
        })

      default:
        return NextResponse.json({
          success: false,
          message: 'Invalid action. Use ?action=stats or ?action=attention'
        }, { status: 400 })
    }
  } catch (error) {
    console.error('Quote expiration API error:', error)
    return NextResponse.json({
      success: false,
      message: 'Failed to process request',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * POST: Process expired quotes (manual trigger)
 */
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const result = await processExpiredQuotes()

    return NextResponse.json({
      success: true,
      message: `Processed ${result.processed} quotes, updated ${result.updated} expired quotes`,
      data: {
        processed: result.processed,
        updated: result.updated,
        errors: result.errors
      }
    })
  } catch (error) {
    console.error('Quote expiration processing error:', error)
    return NextResponse.json({
      success: false,
      message: 'Failed to process expired quotes',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}