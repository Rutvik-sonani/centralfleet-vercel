import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

// GET /api/admin/rates - Fetch carrier rates with filtering and pagination
export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getRateStats()
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Filter parameters
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || 'all'
    const carrierId = searchParams.get('carrier_id') || ''
    const routeFilter = searchParams.get('route') || ''
    const fromLocation = searchParams.get('from_location') || ''
    const toLocation = searchParams.get('to_location') || ''
    const equipmentType = searchParams.get('equipment_type') || ''
    const vehicleType = searchParams.get('vehicle_type') || ''
    const validOnly = searchParams.get('valid_only') === 'true'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const sortBy = searchParams.get('sort_by') || 'createdAt'
    const sortOrder = searchParams.get('sort_order') || 'desc'
    
    // Advanced filter parameters
    const minPrice = searchParams.get('min_price')
    const maxPrice = searchParams.get('max_price')
    const validFrom = searchParams.get('valid_from')
    const validTo = searchParams.get('valid_to')
    const expiryType = searchParams.get('expiry_type')

    // Validate sort field to prevent Prisma errors (fields from Rate model)
    const validSortFields = ['createdAt', 'updatedAt', 'basePrice', 'totalRate', 'validUntil']
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'createdAt'

    // Build where clause for Rate
    const whereClause: any = { deletedAt: null, isDisabled: false }
    
    // Filter by search term (all visible columns: rateId, carrier, route cities/states, vehicle type, equipment)
    if (search) {
      const searchLower = search.trim()
      whereClause.OR = [
        { rateId: { contains: searchLower, mode: 'insensitive' } },
        { carrierName: { contains: searchLower, mode: 'insensitive' } },
        { fromCity: { contains: searchLower, mode: 'insensitive' } },
        { fromState: { contains: searchLower, mode: 'insensitive' } },
        { toCity: { contains: searchLower, mode: 'insensitive' } },
        { toState: { contains: searchLower, mode: 'insensitive' } },
        { vehicleType: { contains: searchLower, mode: 'insensitive' } },
        { equipmentType: { contains: searchLower, mode: 'insensitive' } }
      ]
    }

    // Filter by equipment type (multiple types on Rate)
    if (equipmentType) {
      const types = equipmentType.split(',').map(type => type.trim().toUpperCase())
      if (types.length > 0) {
        whereClause.equipmentType = {
          in: types
        }
      }
    }

    if (vehicleType) {
      whereClause.vehicleType = { contains: vehicleType.trim(), mode: 'insensitive' }
    }

    // Filter by valid rates only
    if (validOnly) {
      whereClause.validUntil = {
        gt: new Date()
      }
    }

    // Advanced filters
    // Price range filter (on totalRate)
    if (minPrice || maxPrice) {
      whereClause.totalRate = {}
      if (minPrice) {
        whereClause.totalRate.gte = parseFloat(minPrice)
      }
      if (maxPrice) {
        whereClause.totalRate.lte = parseFloat(maxPrice)
      }
    }

    // Valid until date range filter
    if (validFrom || validTo) {
      whereClause.validUntil = {}
      if (validFrom) {
        // Set to start of day for validFrom
        const fromDate = new Date(validFrom)
        fromDate.setHours(0, 0, 0, 0)
        whereClause.validUntil.gte = fromDate
      }
      if (validTo) {
        // Set to end of day for validTo
        const toDate = new Date(validTo)
        toDate.setHours(23, 59, 59, 999)
        whereClause.validUntil.lte = toDate
      }
    }

    // Expiry type filter
    if (expiryType && expiryType !== 'all') {
      const now = new Date()
      if (expiryType === 'has-expiry') {
        whereClause.validUntil = {
          not: null
        }
      } else if (expiryType === 'no-expiry') {
        whereClause.validUntil = null
      }
    }

    // Route filter (multiple routes) using Rate.fromCity/fromState/toCity/toState
    if (routeFilter) {
      console.log('Original route filter:', routeFilter)
      // The route filter comes as URL encoded: "Thornhill%2C+ON+%E2%86%92+St.+John%27s%2C+NL+A1C+1H7"
      // Which decodes to: "Thornhill, ON → St. John's, NL A1C 1H7"
      // This is a single route, not multiple routes separated by commas
      // We need to handle this as a single route
      const routes = [routeFilter.trim()]
      console.log('Routes to process:', routes)
      
      if (routes.length > 0) {
        const routeConditions = routes.map(route => {
          console.log('Processing route:', route)
          // Try different arrow characters that might be used
          const arrowChars = [' → ', ' -> ', ' →', '->', '→']
          let from = ''
          let to = ''
          
          for (const arrow of arrowChars) {
            if (route.includes(arrow)) {
              const parts = route.split(arrow)
              from = parts[0]?.trim() || ''
              to = parts[1]?.trim() || ''
              break
            }
          }
          
          console.log('Split route - from:', from, 'to:', to)
          
          if (from && to) {
            // Clean up the route parts - remove extra spaces and handle city, state format
            // For "Thornhill, ON" -> fromCity: "Thornhill", fromState: "ON"
            const fromParts = from.split(',')
            const fromCity = fromParts[0].trim()
            const fromState = fromParts[1]?.trim() || ''
            
            // For "St. John's, NL A1C 1H7" -> toCity: "St. John's", toState: "NL A1C 1H7"
            const toParts = to.split(',')
            const toCity = toParts[0].trim()
            const toState = toParts[1]?.trim() || ''
            
            // Debug: Log the parsed route parts
            console.log('Parsed route parts:', { fromCity, fromState, toCity, toState })
            
            // The issue is that we're only matching "ON" and "St. John's" instead of the full route
            return {
              AND: [
                {
                  fromCity: {
                    contains: fromCity,
                    mode: 'insensitive'
                  }
                },
                {
                  toCity: {
                    contains: toCity,
                    mode: 'insensitive'
                  }
                },
                // Match state if provided - this is crucial for the route matching
                ...(fromState ? [{
                  fromState: {
                    contains: fromState,
                    mode: 'insensitive'
                  }
                }] : []),
                ...(toState ? [{
                  toState: {
                    contains: toState,
                    mode: 'insensitive'
                  }
                }] : [])
              ]
            }
          }
          return null
        }).filter(Boolean)

        if (routeConditions.length > 0) {
          // If we already have an OR clause from search, we need to combine them
          if (whereClause.OR) {
            whereClause.AND = whereClause.AND || []
            whereClause.AND.push({
              OR: routeConditions
            })
          } else {
            whereClause.OR = routeConditions
          }
        }
      }
    }

    // From/To location filtering (separate from route filter) on Rate.fromCity/toCity
    if (fromLocation || toLocation) {
      const locationConditions = []
      
      if (fromLocation) {
        locationConditions.push({
          fromCity: {
            contains: fromLocation,
            mode: 'insensitive'
          }
        })
      }
      
      if (toLocation) {
        locationConditions.push({
          toCity: {
            contains: toLocation,
            mode: 'insensitive'
          }
        })
      }
      
      if (locationConditions.length > 0) {
        if (whereClause.OR) {
          // If we already have an OR clause, we need to combine them
          whereClause.AND = [
            { OR: whereClause.OR },
            { AND: locationConditions }
          ]
          delete whereClause.OR
        } else {
          whereClause.AND = locationConditions
        }
      }
    }

    // Carrier filter (multiple carriers by name) on Rate.carrierName
    if (carrierId) {
      const carrierNames = carrierId.split(',').map(name => name.trim())
      if (carrierNames.length > 0) {
        whereClause.carrierName = {
          in: carrierNames
        }
      }
    }

    const now = new Date()
    const nowPlus7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    const statusConditions = {
      active: { OR: [{ validUntil: null }, { validUntil: { gt: nowPlus7 } }] } as const,
      expiring_soon: { validUntil: { gte: now, lte: nowPlus7 } } as const,
      expired: { validUntil: { lt: now } } as const
    }

    // Base where (no status) for filtered tab counts
    const baseWhere = JSON.parse(JSON.stringify(whereClause))

    // Status filter for list query
    if (status && status !== 'all') {
      const statusCondition = status === 'expired' ? statusConditions.expired
        : status === 'expiring_soon' ? statusConditions.expiring_soon
        : statusConditions.active
      whereClause.AND = Array.isArray(whereClause.AND) ? whereClause.AND : []
      whereClause.AND.push(statusCondition)
    }

    // Get total count for current list (with status filter)
    const totalCount = await prisma.rate.count({
      where: whereClause
    })

    // Per-status counts for the same filters (so tabs match filtered results)
    const addStatusToBase = (cond: object) => ({
      ...baseWhere,
      AND: [...(Array.isArray(baseWhere.AND) ? baseWhere.AND : []), cond]
    })
    const [countAll, countActive, countExpiringSoon, countExpired] = await Promise.all([
      prisma.rate.count({ where: baseWhere }),
      prisma.rate.count({ where: addStatusToBase(statusConditions.active) }),
      prisma.rate.count({ where: addStatusToBase(statusConditions.expiring_soon) }),
      prisma.rate.count({ where: addStatusToBase(statusConditions.expired) })
    ])

    // Get rates
    const rates = await prisma.rate.findMany({
      where: whereClause,
      orderBy: {
        [finalSortBy]: sortOrder as 'asc' | 'desc'
      },
      skip: (page - 1) * limit,
      take: limit
    })

    // Transform Rate records into AdminRate shape expected by frontend
    const transformedRates = rates.map(rate => {
      const now = new Date()
      const validUntil = rate.validUntil ? new Date(rate.validUntil) : null
      const daysLeft = validUntil ? Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null

      // Status logic:
      // - expired: validUntil in the past
      // - expiring_soon: validUntil in the future but within 7 days
      // - active: everything else (including no expiry)
      let uiStatus: 'active' | 'expiring_soon' | 'expired' = 'active'
      if (validUntil && validUntil < now) {
        uiStatus = 'expired'
      } else if (validUntil && daysLeft !== null && daysLeft <= 7) {
        uiStatus = 'expiring_soon'
      }

      return {
        id: rate.id,
        rate_id: rate.rateId,
        carrier: {
          id: rate.carrierId ?? '',
          name: rate.carrierName,
          rating: 0,
          performance_score: 0,
          on_time_rate: 0,
          preferred: false
        },
        route: {
          from: `${rate.fromCity}, ${rate.fromState}`,
          to: `${rate.toCity}, ${rate.toState}`
        },
        vehicle: null,
        vehicle_type: rate.vehicleType ?? null,
        vehicleType: rate.vehicleType ?? null,
        equipment: rate.equipmentType,
        base_price: Number(rate.basePrice),
        fuel_surcharge: rate.fuelSurcharge != null ? Number(rate.fuelSurcharge) : null,
        price: Number(rate.totalRate),
        customer_price: Number(rate.totalRate),
        margin: Number(rate.totalRate) - Number(rate.basePrice),
        margin_percentage: 0,
        valid_until: rate.validUntil?.toISOString() ?? null,
        days_left: daysLeft,
        source: rate.sourceType,
        status: uiStatus,
        quote_id: '',
        customer: {
          name: '',
          company: ''
        },
        contact_person: null,
        payment_terms: null,
        transit_days: null,
        estimated_pickup: null,
        estimated_delivery: null,
        received_at: rate.createdAt.toISOString(),
        updated_at: rate.updatedAt.toISOString(),
        notes: null,
        selected: false,
        selected_at: null
      }
    })

    // Calculate pagination
    const totalPages = Math.ceil(totalCount / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    return NextResponse.json({
      success: true,
      data: {
        rates: transformedRates,
        pagination: {
          current_page: page,
          per_page: limit,
          total_items: totalCount,
          total_pages: totalPages,
          has_next_page: hasNextPage,
          has_prev_page: hasPrevPage
        },
        counts: {
          all: countAll,
          active: countActive,
          expiring_soon: countExpiringSoon,
          expired: countExpired
        },
        filters: {
          search,
          status,
          carrier_id: carrierId,
          route: routeFilter,
          from_location: fromLocation,
          to_location: toLocation,
          equipment_type: equipmentType,
          vehicle_type: vehicleType,
          valid_only: validOnly,
          sort_by: finalSortBy,
          sort_order: sortOrder,
          min_price: minPrice,
          max_price: maxPrice,
          valid_from: validFrom,
          valid_to: validTo,
          expiry_type: expiryType
        }
      }
    })

  } catch (error) {
    console.error('Error fetching rates:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch rates',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Helper function to get rate statistics
async function getRateStats() {
  try {
    const now = new Date()
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    
    const nowPlus7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    // Active rates: not expired and not disabled — matches "Available now"
    const activeRates = await prisma.rate.count({
      where: {
        deletedAt: null,
        isDisabled: false,
        OR: [
          { validUntil: null },
          { validUntil: { gt: now } }
        ]
      }
    })

    // Expiring soon (validUntil within next 7 days) - for status tab count
    const expiringSoonRates = await prisma.rate.count({
      where: {
        deletedAt: null,
        isDisabled: false,
        validUntil: { gte: now, lte: nowPlus7 }
      }
    })

    // Expired (validUntil in the past) - for status tab count
    const expiredRates = await prisma.rate.count({
      where: {
        deletedAt: null,
        isDisabled: false,
        validUntil: { lt: now }
      }
    })

    // Fresh rates (created in last 24 hours)
    const freshQuotes = await prisma.rate.count({
      where: {
        deletedAt: null,
        isDisabled: false,
        createdAt: {
          gte: yesterday
        }
      }
    })

    // Calculate average response time
    const recentRequests = await prisma.carrierQuoteRequest.findMany({
      where: {
        sentAt: {
          gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        },
        responseReceivedAt: {
          not: null
        }
      },
      select: {
        sentAt: true,
        responseReceivedAt: true
      },
      take: 100
    })

    let avgResponseTime = 2 // Default 2 hours
    if (recentRequests.length > 0) {
      const totalResponseTime = recentRequests.reduce((sum, request) => {
        if (request.responseReceivedAt && request.sentAt) {
          const responseTime = (request.responseReceivedAt.getTime() - request.sentAt.getTime()) / (1000 * 60 * 60) // Convert to hours
          return sum + responseTime
        }
        return sum
      }, 0)
      avgResponseTime = Math.round((totalResponseTime / recentRequests.length) * 10) / 10
    }

    // Success rate: percentage of rates from last 30 days that are still active
    const totalRatesLast30 = await prisma.rate.count({
      where: {
        deletedAt: null,
        isDisabled: false,
        createdAt: {
          gte: thirtyDaysAgo
        }
      }
    })

    const successfulRatesLast30 = await prisma.rate.count({
      where: {
        deletedAt: null,
        isDisabled: false,
        createdAt: {
          gte: thirtyDaysAgo
        },
        OR: [
          { validUntil: null },
          { validUntil: { gt: now } }
        ]
      }
    })

    const successRate = totalRatesLast30 > 0 ? Math.round((successfulRatesLast30 / totalRatesLast30) * 100) : 0

    return {
      active_rates: activeRates,
      expiring_soon_rates: expiringSoonRates,
      expired_rates: expiredRates,
      fresh_quotes: freshQuotes,
      avg_response_time: avgResponseTime,
      success_rate: successRate
    }

  } catch (error) {
    console.error('Error calculating rate stats:', error)
    return {
      active_rates: 0,
      expiring_soon_rates: 0,
      expired_rates: 0,
      fresh_quotes: 0,
      avg_response_time: 2,
      success_rate: 0
    }
  }
}

// POST /api/admin/rates - Create a new rate (manual entry)
export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const body = await request.json()
    const {
      carrierId,
      quoteId,
      carrierAmount,
      customerAmount,
      transportType,
      validUntil,
      paymentTerms,
      transitDays,
      estimatedPickupDate,
      estimatedDeliveryDate,
      adminNotes,
      source = 'MANUAL'
    } = body

    // Validate required fields
    if (!carrierId || !quoteId || !carrierAmount) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: carrierId, quoteId, carrierAmount'
        },
        { status: 400 }
      )
    }

    // Calculate margin
    const margin = customerAmount && carrierAmount ? Number(customerAmount) - Number(carrierAmount) : 0
    const marginPercentage = customerAmount && customerAmount > 0 ? (margin / Number(customerAmount)) * 100 : 0

    // Create a carrier quote request first (if it doesn't exist)
    let carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        quoteId: parseInt(quoteId),
        carrierId: carrierId
      }
    })

    if (!carrierRequest) {
      // Generate request ID
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const requestCount = await prisma.carrierQuoteRequest.count({
        where: {
          requestId: {
            startsWith: `CQR-${today}-`
          }
        }
      })
      const requestId = `CQR-${today}-${(requestCount + 1).toString().padStart(4, '0')}`

      carrierRequest = await prisma.carrierQuoteRequest.create({
        data: {
          requestId,
          quoteId: parseInt(quoteId),
          carrierId: carrierId,
          status: 'COMPLETED',
          priority: 'NORMAL',
          sentByAdminId: 1, // Default admin user
          responseReceivedAt: new Date()
        }
      })
    }

    // Generate carrier quote ID
    const quoteCount = await prisma.carrierQuote.count()
    const carrierQuoteId = `CQ-${(quoteCount + 1).toString().padStart(6, '0')}`

    // Create the carrier quote (rate)
    const newRate = await prisma.carrierQuote.create({
      data: {
        carrierRequestId: carrierRequest.id,
        quoteId: parseInt(quoteId),
        carrierId: carrierId,
        carrierQuoteId,
        status: 'REVIEWED',
        carrierAmount: Number(carrierAmount),
        customerAmount: customerAmount ? Number(customerAmount) : Number(carrierAmount),
        margin,
        marginPercentage,
        transportType: transportType || 'OPEN',
        validUntil: validUntil ? new Date(validUntil) : null,
        paymentTerms: paymentTerms || 'Net 30',
        transitDays: transitDays || null,
        estimatedPickupDate: estimatedPickupDate ? new Date(estimatedPickupDate) : null,
        estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
        adminNotes: adminNotes || `Manual rate entry - ${source}`,
        reviewedByAdminId: 1, // Default admin user
        reviewedAt: new Date()
      },
      include: {
        carrier: {
          select: {
            name: true
          }
        },
        quote: {
          select: {
            quoteId: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        id: newRate.id,
        rate_id: newRate.carrierQuoteId,
        carrier_name: newRate.carrier.name,
        quote_id: newRate.quote.quoteId,
        amount: Number(newRate.carrierAmount),
        created_at: newRate.createdAt.toISOString()
      },
      message: 'Rate created successfully'
    })

  } catch (error) {
    console.error('Error creating rate:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create rate',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}