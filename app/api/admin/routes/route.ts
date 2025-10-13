import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    // Build the where clause for route search
    const whereClause = search ? {
      OR: [
        {
          AND: [
            { pickupCity: { contains: search, mode: 'insensitive' as const } },
            { deliveryCity: { not: null } }
          ]
        },
        {
          AND: [
            { deliveryCity: { contains: search, mode: 'insensitive' as const } },
            { pickupCity: { not: null } }
          ]
        }
      ]
    } : {}

    // Get unique routes from quotes
    const routes = await prisma.quote.findMany({
      where: whereClause,
      select: {
        pickupCity: true,
        pickupState: true,
        deliveryCity: true,
        deliveryState: true,
      },
      distinct: ['pickupCity', 'pickupState', 'deliveryCity', 'deliveryState'],
      take: limit,
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Format routes as "City, State → City, State"
    const formattedRoutes = routes
      .filter(route => route.pickupCity && route.deliveryCity)
      .map(route => {
        const pickup = `${route.pickupCity}${route.pickupState ? `, ${route.pickupState}` : ''}`
        const delivery = `${route.deliveryCity}${route.deliveryState ? `, ${route.deliveryState}` : ''}`
        return `${pickup} → ${delivery}`
      })

    // Remove duplicates
    const uniqueRoutes = [...new Set(formattedRoutes)]

    return NextResponse.json({
      success: true,
      routes: uniqueRoutes,
      total: uniqueRoutes.length
    })

  } catch (error) {
    console.error('Error fetching routes:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch routes',
        routes: [],
        total: 0
      },
      { status: 500 }
    )
  }
}
