import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const limit = parseInt(searchParams.get('limit') || '10')
    
    if (search.length < 2) {
      return NextResponse.json({
        success: true,
        locations: []
      })
    }

    // Search for unique locations from quotes
    const locations = await prisma.quote.findMany({
      where: {
        OR: [
          { pickupCity: { contains: search, mode: 'insensitive' } },
          { pickupState: { contains: search, mode: 'insensitive' } },
          { deliveryCity: { contains: search, mode: 'insensitive' } },
          { deliveryState: { contains: search, mode: 'insensitive' } }
        ]
      },
      select: {
        pickupCity: true,
        pickupState: true,
        deliveryCity: true,
        deliveryState: true
      },
      distinct: ['pickupCity', 'pickupState', 'deliveryCity', 'deliveryState'],
      take: limit * 2 // Get more to account for duplicates
    })

    // Create unique location strings
    const uniqueLocations = new Set<string>()
    
    locations.forEach(quote => {
      // Add pickup locations
      if (quote.pickupCity && quote.pickupState) {
        const pickupLocation = `${quote.pickupCity}, ${quote.pickupState}`
        if (pickupLocation.toLowerCase().includes(search.toLowerCase())) {
          uniqueLocations.add(pickupLocation)
        }
      }
      
      // Add delivery locations
      if (quote.deliveryCity && quote.deliveryState) {
        const deliveryLocation = `${quote.deliveryCity}, ${quote.deliveryState}`
        if (deliveryLocation.toLowerCase().includes(search.toLowerCase())) {
          uniqueLocations.add(deliveryLocation)
        }
      }
    })

    // Convert to array and limit results
    const locationArray = Array.from(uniqueLocations).slice(0, limit)

    return NextResponse.json({
      success: true,
      locations: locationArray
    })

  } catch (error) {
    console.error('Error fetching locations:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch locations',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
