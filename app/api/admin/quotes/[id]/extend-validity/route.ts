import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { extendQuoteValidity } from '@/lib/services/quote-expiration-service'
import { getAuth } from '@/lib/auth'

/**
 * POST: Extend quote validity period
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const quoteId = parseInt(params.id)
    if (isNaN(quoteId)) {
      return NextResponse.json({
        success: false,
        message: 'Invalid quote ID'
      }, { status: 400 })
    }

    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json({
        success: false,
        message: 'Authentication required'
      }, { status: 401 })
    }

    const body = await request.json()
    const { newValidUntil, reason } = body

    if (!newValidUntil) {
      return NextResponse.json({
        success: false,
        message: 'newValidUntil is required'
      }, { status: 400 })
    }

    const validUntilDate = new Date(newValidUntil)
    if (isNaN(validUntilDate.getTime())) {
      return NextResponse.json({
        success: false,
        message: 'Invalid date format for newValidUntil'
      }, { status: 400 })
    }

    // Check if the new date is in the future
    if (validUntilDate <= new Date()) {
      return NextResponse.json({
        success: false,
        message: 'New validity date must be in the future'
      }, { status: 400 })
    }

    const result = await extendQuoteValidity(
      quoteId,
      validUntilDate,
      `${user.firstName} ${user.lastName}`,
      reason
    )

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message
      })
    } else {
      return NextResponse.json({
        success: false,
        message: result.message
      }, { status: 400 })
    }
  } catch (error) {
    console.error('Quote validity extension error:', error)
    return NextResponse.json({
      success: false,
      message: 'Failed to extend quote validity',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}