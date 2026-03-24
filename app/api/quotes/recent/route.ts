import { NextRequest, NextResponse } from 'next/server'
import { getQuotesByOrganization } from '@/lib/quotes'
import { getAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const limit = searchParams.get('limit')
    const limitNum = limit ? parseInt(limit) : 5
    
    const result = await getQuotesByOrganization(userId, 'sent', { limit: limitNum })
    
    // Format quotes for dashboard UI
    const recentQuotes = (result.quotes || []).map((quote: any) => ({
      id: quote.quote_id,
      vehicle: `${quote.vehicles?.[0]?.year} ${quote.vehicles?.[0]?.make} ${quote.vehicles?.[0]?.model}`,
      vin: quote.vehicles?.[0]?.vin?.slice(-6) || 'N/A',
      route: {
        from: `${quote.pickup_city}, ${quote.pickup_state}`,
        to: `${quote.delivery_city}, ${quote.delivery_state}`
      },
      amount: quote.total_price || 0,
      expiresIn: quote.valid_until ? calculateTimeLeft(quote.valid_until) : 'No expiry',
      urgent: quote.valid_until ? isUrgent(quote.valid_until) : false
    }))
    
    return NextResponse.json({
      success: true,
      quotes: recentQuotes
    })
  } catch (error) {
    console.error('Get recent quotes error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper functions
function calculateTimeLeft(validUntil: string): string {
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  
  if (diff <= 0) return 'Expired'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  
  if (days > 0) return `${days} day${days === 1 ? '' : 's'}`
  if (hours > 0) return `${hours} hour${hours === 1 ? '' : 's'}`
  return 'Less than 1 hour'
}

function isUrgent(validUntil: string): boolean {
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  const hoursLeft = diff / (1000 * 60 * 60)
  
  return hoursLeft <= 24 // Consider urgent if less than 24 hours left
}