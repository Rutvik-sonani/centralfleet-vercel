import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

// POST /api/admin/quotes/fix-status - One-time fix for quotes with carriers contacted but status still 'requested'
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    // Find all quotes that:
    // 1. Have status 'REQUESTED' 
    // 2. Have carrier requests sent (carrierRequests exists)
    const quotesToUpdate = await prisma.quote.findMany({
      where: {
        status: 'REQUESTED',
        deletedAt: null,
        carrierRequests: {
          some: {}
        }
      },
      include: {
        carrierRequests: {
          select: {
            id: true,
            status: true,
            sentAt: true
          }
        }
      }
    })

    const updateResults = []

    for (const quote of quotesToUpdate) {
      // Update the quote status to 'SOURCING_RATES'
      const updatedQuote = await prisma.quote.update({
        where: { id: quote.id },
        data: { 
          status: 'SOURCING_RATES',
          updatedAt: new Date()
        }
      })

      updateResults.push({
        quoteId: quote.quoteId,
        id: quote.id,
        previousStatus: 'REQUESTED',
        newStatus: 'SOURCING_RATES',
        carrierRequestsCount: quote.carrierRequests.length,
        updatedAt: updatedQuote.updatedAt
      })

      console.log(`Fixed quote ${quote.quoteId}: status updated from 'REQUESTED' to 'SOURCING_RATES' (${quote.carrierRequests.length} carrier requests found)`)
    }

    return NextResponse.json({
      success: true,
      data: {
        quotesUpdated: updateResults.length,
        updates: updateResults
      },
      message: `Successfully updated ${updateResults.length} quotes from 'REQUESTED' to 'SOURCING_RATES' status`
    })

  } catch (error) {
    console.error('Error fixing quote statuses:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fix quote statuses',
        details: error.message
      },
      { status: 500 }
    )
  }
}