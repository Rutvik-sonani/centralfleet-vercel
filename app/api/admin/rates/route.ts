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
    const validOnly = searchParams.get('valid_only') === 'true'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const sortBy = searchParams.get('sort_by') || 'receivedAt'
    const sortOrder = searchParams.get('sort_order') || 'desc'
    
    // Advanced filter parameters
    const minPrice = searchParams.get('min_price')
    const maxPrice = searchParams.get('max_price')
    const validFrom = searchParams.get('valid_from')
    const validTo = searchParams.get('valid_to')
    const expiryType = searchParams.get('expiry_type')

    // Validate sort field to prevent Prisma errors
    const validSortFields = ['receivedAt', 'createdAt', 'updatedAt', 'carrierAmount', 'validUntil', 'status']
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'receivedAt'

    // Build where clause
    const whereClause: any = {}
    
    // Filter by search term (carrier name, quote ID, route)
    if (search) {
      whereClause.OR = [
        {
          carrier: {
            name: {
              contains: search,
              mode: 'insensitive'
            }
          }
        },
        {
          quote: {
            quoteId: {
              contains: search,
              mode: 'insensitive'
            }
          }
        },
        {
          OR: [
            {
              quote: {
                pickupCity: {
                  contains: search,
                  mode: 'insensitive'
                }
              }
            },
            {
              quote: {
                deliveryCity: {
                  contains: search,
                  mode: 'insensitive'
                }
              }
            }
          ]
        }
      ]
    }

    // Filter by status
    if (status !== 'all') {
    const statusMapping: Record<string, string> = {
      'fresh': 'RECEIVED',
      'active': 'APPROVED',
      'used': 'SELECTED',
      'expired': 'EXPIRED'
    }
      whereClause.status = statusMapping[status] || status.toUpperCase()
    }

    // Note: Carrier filtering is handled below in the advanced filters section

    // Filter by equipment type (multiple types)
    if (equipmentType) {
      const types = equipmentType.split(',').map(type => type.trim().toUpperCase())
      if (types.length > 0) {
        whereClause.transportType = {
          in: types
        }
      }
    }

    // Filter by valid rates only
    if (validOnly) {
      whereClause.validUntil = {
        gt: new Date()
      }
    }

    // Advanced filters
    // Price range filter
    if (minPrice || maxPrice) {
      whereClause.carrierAmount = {}
      if (minPrice) {
        whereClause.carrierAmount.gte = parseFloat(minPrice)
      }
      if (maxPrice) {
        whereClause.carrierAmount.lte = parseFloat(maxPrice)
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

    // Route filter (multiple routes)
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
            // We need to match the full route format, not just parts
            
            // For the route "Thornhill, ON → St. John's, NL A1C 1H7"
            // We need to match the full route format, not just parts
            // The issue is that we're only matching "ON" and "St. John's" instead of the full route
            
            // We need to match the full route format, not just parts
            // The problem is that the route parsing is not handling the full route format correctly
            return {
              AND: [
                {
                  quote: {
                    pickupCity: {
                      contains: fromCity,
                      mode: 'insensitive'
                    }
                  }
                },
                {
                  quote: {
                    deliveryCity: {
                      contains: toCity,
                      mode: 'insensitive'
                    }
                  }
                },
                // Match state if provided - this is crucial for the route matching
                ...(fromState ? [{
                  quote: {
                    pickupState: {
                      contains: fromState,
                      mode: 'insensitive'
                    }
                  }
                }] : []),
                ...(toState ? [{
                  quote: {
                    deliveryState: {
                      contains: toState,
                      mode: 'insensitive'
                    }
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

    // From/To location filtering (separate from route filter)
    if (fromLocation || toLocation) {
      const locationConditions = []
      
      if (fromLocation) {
        locationConditions.push({
          quote: {
            pickupCity: {
              contains: fromLocation,
              mode: 'insensitive'
            }
          }
        })
      }
      
      if (toLocation) {
        locationConditions.push({
          quote: {
            deliveryCity: {
              contains: toLocation,
              mode: 'insensitive'
            }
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

    // Carrier filter (multiple carriers by name)
    if (carrierId) {
      const carrierNames = carrierId.split(',').map(name => name.trim())
      if (carrierNames.length > 0) {
        whereClause.carrier = {
          name: {
            in: carrierNames
          }
        }
      }
    }

    // Status filter (multiple statuses)
    if (status && status !== 'all') {
      const statuses = status.split(',').map(s => s.trim())
      if (statuses.length > 0) {
        const statusMapping: Record<string, string> = {
          'fresh': 'RECEIVED',
          'active': 'APPROVED', 
          'used': 'SELECTED',
          'expired': 'EXPIRED'
        }
        const mappedStatuses = statuses.map(s => statusMapping[s] || s.toUpperCase())
        whereClause.status = {
          in: mappedStatuses
        }
      }
    }

    // Debug: Log the final where clause
    console.log('Final where clause:', JSON.stringify(whereClause, null, 2))
    
    // Get total count
    const totalCount = await prisma.carrierQuote.count({
      where: whereClause
    })

    // Get rates with relations
    const carrierQuotes = await prisma.carrierQuote.findMany({
      where: whereClause,
      include: {
        carrier: {
          select: {
            id: true,
            name: true,
            rating: true,
            performanceScore: true,
            onTimeRate: true,
            preferred: true
          }
        },
        quote: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                company: true
              }
            },
            vehicles: {
              select: {
                id: true,
                year: true,
                make: true,
                model: true,
                condition: true,
                transportType: true
              }
            }
          }
        },
        contactPerson: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        reviewedByAdmin: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: {
        [finalSortBy]: sortOrder as 'asc' | 'desc'
      },
      skip: (page - 1) * limit,
      take: limit
    })

    // Transform data for rates view
    const transformedRates = carrierQuotes.map(quote => {
      const vehicle = quote.quote.vehicles[0]
      const route = {
        from: `${quote.quote.pickupCity}, ${quote.quote.pickupState}`,
        to: `${quote.quote.deliveryCity}, ${quote.quote.deliveryState}`
      }
      
      // Calculate validity status
      const now = new Date()
      const validUntil = quote.validUntil ? new Date(quote.validUntil) : null
      const daysLeft = validUntil ? Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null
      
      let rateStatus = 'active'
      if (quote.selectedForCustomer) {
        rateStatus = 'used'
      } else if (validUntil && validUntil < now) {
        rateStatus = 'expired'
      } else if (quote.status === 'RECEIVED') {
        rateStatus = 'fresh'
      }

      return {
        id: quote.id,
        rate_id: quote.carrierQuoteId,
        carrier: {
          id: quote.carrier.id,
          name: quote.carrier.name,
          rating: quote.carrier.rating,
          performance_score: quote.carrier.performanceScore,
          on_time_rate: quote.carrier.onTimeRate,
          preferred: quote.carrier.preferred
        },
        route,
        vehicle: vehicle ? {
          year: vehicle.year,
          make: vehicle.make,
          model: vehicle.model,
          condition: vehicle.condition
        } : null,
        equipment: quote.transportType || 'OPEN',
        price: Number(quote.carrierAmount),
        customer_price: Number(quote.customerAmount),
        margin: Number(quote.margin),
        margin_percentage: Number(quote.marginPercentage),
        valid_until: quote.validUntil?.toISOString(),
        days_left: daysLeft,
        source: quote.carrierRequest?.priority === 'HIGH' ? 'Customer RFQ' : 'Market Research',
        status: rateStatus,
        quote_id: quote.quote.quoteId,
        customer: {
          name: `${quote.quote.user.firstName} ${quote.quote.user.lastName}`,
          company: quote.quote.user.company
        },
        contact_person: quote.contactPerson,
        payment_terms: quote.paymentTerms,
        transit_days: quote.transitDays,
        estimated_pickup: quote.estimatedPickupDate?.toISOString(),
        estimated_delivery: quote.estimatedDeliveryDate?.toISOString(),
        received_at: quote.receivedAt.toISOString(),
        updated_at: quote.updatedAt.toISOString(),
        notes: quote.adminNotes,
        selected: quote.selectedForCustomer,
        selected_at: quote.selectedAt?.toISOString()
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
        filters: {
          search,
          status,
          carrier_id: carrierId,
          route: routeFilter,
          from_location: fromLocation,
          to_location: toLocation,
          equipment_type: equipmentType,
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
    
    // Active rates (valid and not used)
    const activeRates = await prisma.carrierQuote.count({
      where: {
        selectedForCustomer: false,
        validUntil: {
          gt: now
        }
      }
    })

    // Fresh quotes (received in last 24 hours)
    const freshQuotes = await prisma.carrierQuote.count({
      where: {
        receivedAt: {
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

    // Success rate (quotes that resulted in orders)
    const totalQuotes = await prisma.carrierQuote.count({
      where: {
        createdAt: {
          gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
      }
    })

    const successfulQuotes = await prisma.carrierQuote.count({
      where: {
        selectedForCustomer: true,
        createdAt: {
          gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
      }
    })

    const successRate = totalQuotes > 0 ? Math.round((successfulQuotes / totalQuotes) * 100) : 0

    return {
      active_rates: activeRates,
      fresh_quotes: freshQuotes,
      avg_response_time: avgResponseTime,
      success_rate: successRate
    }

  } catch (error) {
    console.error('Error calculating rate stats:', error)
    return {
      active_rates: 0,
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