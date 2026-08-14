import { prisma } from '../prisma'
import { Prisma } from '@prisma/client'
import { Quote, QuoteVehicle } from '../quotes'

export interface AdminQuoteFilters {
  status?: string
  user_id?: number
  assigned_va?: string
  priority?: string
  carrier?: string
  date_range?: {
    start: string
    end: string
  }
  search?: string
  sort_by?: 'created_at' | 'updated_at' | 'total_price' | 'quote_id' | 'priority' | 'days_active'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface QuoteStats {
  total_quotes: number
  pending_quotes: number
  sent_quotes: number
  accepted_quotes: number
  rejected_quotes: number
  cancelled_quotes: number
  total_revenue: number
  avg_quote_value: number
  quotes_this_month: number
  revenue_this_month: number
  conversion_rate: number | null
  expired_quotes: number
  avg_response_time: number | null
}

export async function getAllQuotes(filters: AdminQuoteFilters = {}): Promise<{
  quotes: Quote[]
  total: number
}> {
  try {
    // Build where clause
    const whereClause: Prisma.QuoteWhereInput = {
      deletedAt: null
    }
    
    if (filters.status) {
      whereClause.status = filters.status.toUpperCase() as any
    }
    
    if (filters.user_id) {
      whereClause.userId = filters.user_id
    }

    if (filters.assigned_va) {
      if (filters.assigned_va.toLowerCase() === 'unassigned') {
        whereClause.assignedVaUserId = null
      } else {
        const nameParts = filters.assigned_va.trim().split(/\s+/)
        const firstName = nameParts[0]
        const lastName = nameParts.slice(1).join(' ')
        whereClause.assignedVaUser = {
          role: 'ADMIN',
          deletedAt: null,
          firstName: { equals: firstName, mode: 'insensitive' },
          ...(lastName
            ? { lastName: { equals: lastName, mode: 'insensitive' } }
            : {}),
        }
      }
    }
    
    if (filters.date_range) {
      whereClause.createdAt = {
        gte: new Date(filters.date_range.start),
        lte: new Date(filters.date_range.end)
      }
    }
    
    if (filters.search) {
      whereClause.OR = [
        { quoteId: { contains: filters.search, mode: 'insensitive' } },
        { user: { firstName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { lastName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
        { user: { company: { contains: filters.search, mode: 'insensitive' } } },
        { pickupCity: { contains: filters.search, mode: 'insensitive' } },
        { deliveryCity: { contains: filters.search, mode: 'insensitive' } },
        { vehicles: { some: { 
          OR: [
            { vin: { contains: filters.search, mode: 'insensitive' } },
            { make: { contains: filters.search, mode: 'insensitive' } },
            { model: { contains: filters.search, mode: 'insensitive' } }
          ]
        }}}
      ]
    }
    
    if (filters.carrier) {
      // Filter quotes that have carrier quotes from the specified carrier
      whereClause.carrierQuotes = {
        some: {
          carrier: {
            name: {
              contains: filters.carrier,
              mode: 'insensitive'
            }
          }
        }
      }
    }
    
    // Build order by clause
    const orderBy: Prisma.QuoteOrderByWithRelationInput = {}
    const sortBy = filters.sort_by || 'created_at'
    const sortOrder = filters.sort_order || 'desc'
    
    switch (sortBy) {
      case 'created_at':
        orderBy.createdAt = sortOrder
        break
      case 'updated_at':
        orderBy.updatedAt = sortOrder
        break
      case 'total_price':
        orderBy.totalPrice = sortOrder
        break
      case 'quote_id':
        orderBy.quoteId = sortOrder
        break
      case 'priority':
        // Priority field doesn't exist, fall back to created_at
        orderBy.createdAt = sortOrder
        break
      case 'days_active':
        // Days active is calculated, so we'll sort by created_at (most recent = fewer days)
        orderBy.createdAt = sortOrder === 'asc' ? 'desc' : 'asc'
        break
      default:
        orderBy.createdAt = sortOrder
    }
    
    // Get total count
    const total = await prisma.quote.count({ where: whereClause })
    
    // Get quotes with pagination
    const quotes = await prisma.quote.findMany({
      where: whereClause,
      include: {
        user: true,
        assignedVaUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        },
        vehicles: true,
        orders: {
          where: {
            deletedAt: null
          }
        },
        carrierQuotes: {
          include: {
            carrier: true
          }
        }
      },
      orderBy,
      take: filters.limit,
      skip: filters.offset
    })
    
    
    
    // Transform quotes to admin format with enhanced carrier cost calculation
    const transformedQuotes = await Promise.all(quotes.map(async quote => {
      const transformed = transformQuote(quote)
      
      // Add admin-specific fields
      transformed.customer = {
        id: quote.user.id,
        name: quote.user.company || `${quote.user.firstName} ${quote.user.lastName}`,
        contact: {
          name: `${quote.user.firstName} ${quote.user.lastName}`,
          email: quote.user.email,
          phone: quote.user.phone || 'N/A'
        },
        company: quote.user.company
      }
      
      // Add admin fields
      transformed.assigned_va = quote.assignedVaUser
        ? `${quote.assignedVaUser.firstName || ''} ${quote.assignedVaUser.lastName || ''}`.trim()
        : 'Unassigned'
      transformed.assigned_va_user_id = quote.assignedVaUserId || null
      transformed.priority = 'medium' // Default since priority field doesn't exist
      transformed.days_active = calculateDaysActive(quote.createdAt)
      transformed.status_label = getStatusLabel(quote.status)
      
      // Enhanced carrier cost calculation (same logic as detailed page)
      if (!quote.carrierCost || quote.carrierCost === 0) {
        // First try to get assigned primary carrier, then selected carrier, then fallback to cheapest received quote
        let selectedCarrierQuote = await prisma.carrierQuote.findFirst({
          where: {
            quoteId: quote.id,
            assignedToQuote: true,
            assignmentPriority: 1
          }
        })
        
        // If no assigned primary, try selected carrier quote
        if (!selectedCarrierQuote) {
          selectedCarrierQuote = await prisma.carrierQuote.findFirst({
            where: {
              quoteId: quote.id,
              selectedForCustomer: true
            }
          })
        }
        
        // If no selected quote, get the cheapest received quote
        if (!selectedCarrierQuote) {
          selectedCarrierQuote = await prisma.carrierQuote.findFirst({
            where: {
              quoteId: quote.id,
              OR: [
                { status: 'RECEIVED' },
                { status: 'SELECTED' }
              ]
            },
            orderBy: {
              carrierAmount: 'asc'
            }
          })
        }
        
        if (selectedCarrierQuote) {
          // Calculate carrier cost data - ensure numeric conversion
          const carrierCost = parseFloat(selectedCarrierQuote.carrierAmount.toString())
          const carrierCostPerVehicle = quote.vehicles?.length > 1 
            ? Math.round(carrierCost / quote.vehicles.length)
            : carrierCost
          
          let margin = null
          let marginPercentage = null
          let profit = null
          
          if (quote.totalPrice) {
            profit = parseFloat(quote.totalPrice.toString()) - parseFloat(carrierCost.toString())
            margin = profit
            marginPercentage = (profit / parseFloat(quote.totalPrice.toString())) * 100
          }
          
          // Update the transformed quote with calculated values
          transformed.carrierCost = carrierCost
          transformed.carrier_cost = carrierCost
          transformed.carrierCostPerVehicle = carrierCostPerVehicle
          transformed.selectedCarrierQuoteId = selectedCarrierQuote.id
          transformed.margin = margin
          transformed.marginPercentage = marginPercentage
          transformed.margin_percentage = marginPercentage
          transformed.profit = profit
        }
      } else {
        // Use existing carrier cost data from database
        if (quote.marginPercentage) {
          transformed.marginPercentage = Number(quote.marginPercentage)
          transformed.margin_percentage = Number(quote.marginPercentage)
        }
        
        if (quote.carrierCost) {
          transformed.carrierCost = Number(quote.carrierCost)
          transformed.carrier_cost = Number(quote.carrierCost)
        }
      }
      
      // Include actual margin and carrier cost data from database
      if (quote.pricePerVehicle && quote.totalPrice) {
        transformed.pricing = {
          ...transformed.pricing,
          margin: transformed.margin,
          carrier_cost: transformed.carrier_cost
        }
      }
      
      // Add additional fields for compatibility
      transformed.total_price = quote.totalPrice ? Number(quote.totalPrice) : undefined
      transformed.valid_until = quote.validUntil?.toISOString()
      transformed.validUntil = quote.validUntil?.toISOString()
      transformed.pickup_city = quote.pickupCity
      transformed.delivery_city = quote.deliveryCity
      
      return transformed
    }))
    
    return { quotes: transformedQuotes, total }
  } catch (error) {
    console.error('Error getting all quotes:', error)
    return { quotes: [], total: 0 }
  }
}

export async function getQuoteStats(): Promise<QuoteStats> {
  try {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)
    
    const [
      totalQuotes,
      pendingQuotes,
      sentQuotes,
      acceptedQuotes,
      rejectedQuotes,
      cancelledQuotes,
      totalRevenueResult,
      avgQuoteValueResult,
      quotesThisMonth,
      revenueThisMonthResult,
      sentForResponseTime,
      expiredQuotes
    ] = await Promise.all([
      prisma.quote.count({ where: { deletedAt: null } }),
      prisma.quote.count({ where: { status: 'REQUESTED', deletedAt: null } }),
      prisma.quote.count({ where: { status: 'SENT', deletedAt: null } }),
      prisma.quote.count({ where: { status: 'ACCEPTED', deletedAt: null } }),
      prisma.quote.count({ where: { status: 'REJECTED', deletedAt: null } }),
      prisma.quote.count({ where: { status: 'CANCELLED', deletedAt: null } }),
      prisma.quote.aggregate({
        where: { deletedAt: null },
        _sum: { totalPrice: true }
      }),
      prisma.quote.aggregate({
        where: { deletedAt: null },
        _avg: { totalPrice: true }
      }),
      prisma.quote.count({
        where: {
          deletedAt: null,
          createdAt: { gte: startOfMonth }
        }
      }),
      prisma.quote.aggregate({
        where: {
          deletedAt: null,
          createdAt: { gte: startOfMonth }
        },
        _sum: { totalPrice: true }
      }),
      prisma.quote.findMany({
        where: {
          deletedAt: null,
          sentAt: { not: null }
        },
        select: {
          requestedAt: true,
          createdAt: true,
          sentAt: true
        }
      }),
      prisma.quote.count({
        where: {
          deletedAt: null,
          status: { notIn: ['ACCEPTED', 'REJECTED', 'CANCELLED'] },
          validUntil: { lte: new Date() }
        }
      })
    ])

    const decidedQuotes = acceptedQuotes + rejectedQuotes + expiredQuotes
    const conversionRate = decidedQuotes > 0
      ? Math.round((acceptedQuotes / decidedQuotes) * 100)
      : null

    const responseHours = sentForResponseTime
      .map((quote) => {
        const start = quote.requestedAt || quote.createdAt
        const sentAt = quote.sentAt
        if (!start || !sentAt) return null
        const hours = (sentAt.getTime() - start.getTime()) / (1000 * 60 * 60)
        return Number.isFinite(hours) && hours >= 0 ? hours : null
      })
      .filter((hours): hours is number => hours != null)
    const avgResponseTime = responseHours.length > 0
      ? Math.round((responseHours.reduce((sum, hours) => sum + hours, 0) / responseHours.length) * 10) / 10
      : null
    
    return {
      total_quotes: totalQuotes,
      pending_quotes: pendingQuotes,
      sent_quotes: sentQuotes,
      accepted_quotes: acceptedQuotes,
      rejected_quotes: rejectedQuotes,
      cancelled_quotes: cancelledQuotes,
      total_revenue: Number(totalRevenueResult._sum.totalPrice || 0),
      avg_quote_value: Number(avgQuoteValueResult._avg.totalPrice || 0),
      quotes_this_month: quotesThisMonth,
      revenue_this_month: Number(revenueThisMonthResult._sum.totalPrice || 0),
      conversion_rate: conversionRate,
      expired_quotes: expiredQuotes,
      avg_response_time: avgResponseTime
    }
  } catch (error) {
    console.error('Error getting quote stats:', error)
    return {
      total_quotes: 0,
      pending_quotes: 0,
      sent_quotes: 0,
      accepted_quotes: 0,
      rejected_quotes: 0,
      cancelled_quotes: 0,
      total_revenue: 0,
      avg_quote_value: 0,
      quotes_this_month: 0,
      revenue_this_month: 0,
      conversion_rate: null,
      expired_quotes: 0,
      avg_response_time: null
    }
  }
}

export async function updateQuotePricing(
  quoteId: number,
  pricing: {
    price_per_vehicle: number
    total_price: number
    valid_until: string | null
    transit_days?: string | null
  }
): Promise<Quote | null> {
  try {
    // Build update payload and only touch transitDays when explicitly provided
    const data: Parameters<typeof prisma.quote.update>[0]['data'] = {
      pricePerVehicle: pricing.price_per_vehicle,
      totalPrice: pricing.total_price,
      validUntil: pricing.valid_until ? new Date(pricing.valid_until) : null,
    }

    if (pricing.transit_days !== undefined) {
      data.transitDays = pricing.transit_days || null
    }

    const updatedQuote = await prisma.quote.update({
      where: { id: quoteId },
      data,
      include: {
        user: true,
        vehicles: true,
        // attachments: true
      }
    })
    
    const transformed = transformQuote(updatedQuote)
    
    // Add customer information
    transformed.customer = {
      id: updatedQuote.user.id,
      first_name: updatedQuote.user.firstName,
      last_name: updatedQuote.user.lastName,
      email: updatedQuote.user.email,
      company: updatedQuote.user.company
    }
    
    const { syncInquiryBridgeOnQuoteUpdate } = await import(
      '../services/inquiry-webhook-service'
    )
    syncInquiryBridgeOnQuoteUpdate(quoteId)

    return transformed
  } catch (error) {
    console.error('Error updating quote pricing:', error)
    return null
  }
}

export async function updateQuoteStatus(
  quoteId: number,
  status: 'requested' | 'sent' | 'accepted' | 'rejected' | 'cancelled',
  adminNotes?: string
): Promise<Quote | null> {
  try {
    const result = await prisma.$transaction(async (tx) => {

      console.log("-------------------------------- TRANSACTION START --------------------------------")
      // Prepare update data
      const updateData: Prisma.QuoteUpdateInput = {
        status: status.toUpperCase() as any
      }

      console.log("-------------------------------- UPDATE DATA --------------------------------")
      console.log(updateData)
      // Add timestamp for status change
      if (status === 'sent') {
        updateData.sentAt = new Date()
      } else if (status === 'accepted' || status === 'rejected') {
        updateData.respondedAt = new Date()
      }

      console.log("-------------------------------- STATUS --------------------------------")
      
      // Add admin notes if provided
      if (adminNotes) {
        updateData.internalNotes = adminNotes
      } 

      console.log("-------------------------------- ADMIN NOTES --------------------------------")
      console.log(adminNotes, quoteId, updateData)
      
      // Update the quote
      const updatedQuote = await tx.quote.update({
        where: { id: quoteId },
        data: updateData,
        include: {
          user: true,
          vehicles: true
        }
      })

      console.log("-------------------------------- UPDATED QUOTE --------------------------------")
      console.log(updatedQuote)
      
      // If quote is accepted, create orders for each vehicle
      if (status === 'accepted') {
        // Import the proper order creation function
        const { createOrdersForQuote } = await import('../orders')
        
        // Create one order per vehicle
        await createOrdersForQuote(updatedQuote.id, updatedQuote.userId)
      }
      
      return updatedQuote
    })

    // Create notification for status change (outside transaction to avoid issues).
    // Respect explicit quote email flag: send only when true.
    try {
      const quote = result
      const { createQuoteNotification } = await import('../notifications')
      const quoteMeta = await prisma.quote.findUnique({
        where: { id: quoteId },
        select: { emailNotificationSent: true }
      })
      const shouldNotifyQuoteStatus = quoteMeta?.emailNotificationSent === true
      
      if (!shouldNotifyQuoteStatus) {
        console.log(`ℹ️ Skipping admin quote status notification for ${quote.quoteId} (email flag disabled)`)
      } else if (status === 'accepted') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Accepted',
          `Your quote ${quote.quoteId} has been accepted and orders are being processed`,
          true,
          { skipDelivery: true }
        )
      } else if (status === 'rejected') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Rejected',
          `Your quote ${quote.quoteId} has been rejected. Please contact us for more information`,
          false,
          { skipDelivery: true }
        )
      } else if (status === 'sent') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Available',
          `Your quote ${quote.quoteId} is ready for review`,
          true,
          { skipDelivery: true }
        )
        const { sendQuoteReadyEmailIfRequested } = await import('../quote-status-email')
        await sendQuoteReadyEmailIfRequested(quoteId)
      }
      
      console.log(`✅ Notification created for quote ${quote.quoteId} status: ${status}`)
    } catch (notifError) {
      console.error('Error creating quote status notification:', notifError)
    }
    
    const transformed = transformQuote(result)
    
    // Add customer information
    transformed.customer = {
      id: result.user.id,
      first_name: result.user.firstName,
      last_name: result.user.lastName,
      email: result.user.email,
      company: result.user.company
    }

    const { syncInquiryBridgeOnQuoteUpdate } = await import(
      '../services/inquiry-webhook-service'
    )
    syncInquiryBridgeOnQuoteUpdate(quoteId)
    
    return transformed
  } catch (error) {
    console.error('Error updating quote status:', error)
    return null
  }
}

export async function deleteQuote(quoteId: number, actorId?: number | null): Promise<boolean> {
  try {
    const now = new Date()
    const deletedById = typeof actorId === 'number' && !Number.isNaN(actorId) ? actorId : null

    const result = await prisma.$transaction(async (tx) => {
      const quote = await tx.quote.findFirst({
        where: {
          id: quoteId,
          deletedAt: null
        },
        select: { id: true }
      })

      if (!quote) {
        return false
      }

      const relatedOrders = await tx.order.findMany({
        where: {
          quoteId,
          deletedAt: null
        },
        select: { id: true }
      })

      const relatedOrderIds = relatedOrders.map((order) => order.id)

      if (relatedOrderIds.length > 0) {
        await tx.invoice.updateMany({
          where: {
            orderId: { in: relatedOrderIds },
            deletedAt: null
          },
          data: {
            deletedAt: now,
            deletedById
          }
        })

        await tx.order.updateMany({
          where: {
            id: { in: relatedOrderIds },
            deletedAt: null
          },
          data: {
            deletedAt: now,
            deletedById
          }
        })
      }

      await tx.quote.update({
        where: { id: quoteId },
        data: {
          deletedAt: now,
          deletedById
        }
      })

      return true
    })

    return result
  } catch (error) {
    console.error('Error deleting quote:', error)
    return false
  }
}

export async function updateQuoteRoute(
  quoteId: number,
  route: {
    pickup_address: string
    pickup_city: string
    pickup_state: string
    pickup_zip: string
    pickup_contact_name?: string
    pickup_contact_phone?: string
    delivery_address: string
    delivery_city: string
    delivery_state: string
    delivery_zip: string
    delivery_contact_name?: string
    delivery_contact_phone?: string
  }
): Promise<Quote | null> {
  try {
    const updatedQuote = await prisma.quote.update({
      where: { id: quoteId },
      data: {
        pickupAddress: route.pickup_address,
        pickupCity: route.pickup_city,
        pickupState: route.pickup_state,
        pickupZip: route.pickup_zip,
        pickupContactName: route.pickup_contact_name || null,
        pickupContactPhone: route.pickup_contact_phone || null,
        deliveryAddress: route.delivery_address,
        deliveryCity: route.delivery_city,
        deliveryState: route.delivery_state,
        deliveryZip: route.delivery_zip,
        deliveryContactName: route.delivery_contact_name || null,
        deliveryContactPhone: route.delivery_contact_phone || null,
        updatedAt: new Date()
      },
      include: {
        user: true,
        vehicles: true
      }
    })
    
    const transformed = transformQuote(updatedQuote)
    
    // Add customer information
    transformed.customer = {
      id: updatedQuote.user.id,
      first_name: updatedQuote.user.firstName,
      last_name: updatedQuote.user.lastName,
      email: updatedQuote.user.email,
      company: updatedQuote.user.company
    }
    
    return transformed
  } catch (error) {
    console.error('Error updating quote route:', error)
    return null
  }
}

export async function updateQuoteInstructions(
  quoteId: number,
  specialInstructions: string
): Promise<Quote | null> {
  try {
    const updatedQuote = await prisma.quote.update({
      where: { id: quoteId },
      data: {
        specialInstructions: specialInstructions || null,
        updatedAt: new Date()
      },
      include: {
        user: true,
        vehicles: true
      }
    })
    
    const transformed = transformQuote(updatedQuote)
    
    // Add customer information
    transformed.customer = {
      id: updatedQuote.user.id,
      first_name: updatedQuote.user.firstName,
      last_name: updatedQuote.user.lastName,
      email: updatedQuote.user.email,
      company: updatedQuote.user.company
    }
    
    return transformed
  } catch (error) {
    console.error('Error updating quote instructions:', error)
    return null
  }
}

export async function updateQuoteFull(
  quoteId: number,
  quote: {
    status: 'requested' | 'sent' | 'accepted' | 'rejected'
    price_per_vehicle?: number | null
    total_price?: number | null
    valid_until?: string | null
    transit_days?: string | null
    internal_notes?: string
    pickup_address: string
    pickup_city: string
    pickup_state: string
    pickup_zip: string
    pickup_contact_name?: string
    pickup_contact_phone?: string
    delivery_address: string
    delivery_city: string
    delivery_state: string
    delivery_zip: string
    delivery_contact_name?: string
    delivery_contact_phone?: string
    special_instructions?: string
  }
): Promise<Quote | null> {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Prepare update data
      const updateData: Prisma.QuoteUpdateInput = {
        status: quote.status.toUpperCase() as any,
        pricePerVehicle: quote.price_per_vehicle,
        totalPrice: quote.total_price,
        validUntil: quote.valid_until ? new Date(quote.valid_until) : null,
        transitDays: quote.transit_days || null,
        internalNotes: quote.internal_notes || null,
        pickupAddress: quote.pickup_address,
        pickupCity: quote.pickup_city,
        pickupState: quote.pickup_state,
        pickupZip: quote.pickup_zip,
        pickupContactName: quote.pickup_contact_name || null,
        pickupContactPhone: quote.pickup_contact_phone || null,
        deliveryAddress: quote.delivery_address,
        deliveryCity: quote.delivery_city,
        deliveryState: quote.delivery_state,
        deliveryZip: quote.delivery_zip,
        deliveryContactName: quote.delivery_contact_name || null,
        deliveryContactPhone: quote.delivery_contact_phone || null,
        specialInstructions: quote.special_instructions || null,
        updatedAt: new Date()
      }
      
      // Add timestamp for status change
      if (quote.status === 'sent') {
        updateData.sentAt = new Date()
      } else if (quote.status === 'accepted' || quote.status === 'rejected') {
        updateData.respondedAt = new Date()
      }
      
      // Update the quote
      const updatedQuote = await tx.quote.update({
        where: { id: quoteId },
        data: updateData,
        include: {
          user: true,
          vehicles: true
        }
      })
      
      // If quote is accepted, create an order (if not already exists)
      if (quote.status === 'accepted') {
        const existingOrder = await tx.order.findFirst({
          where: { quoteId: updatedQuote.id }
        })
        
        if (!existingOrder) {
          // Import the proper order creation function
          const { createOrdersForQuote } = await import('../orders')
          
          // Create one order per vehicle
          await createOrdersForQuote(updatedQuote.id, updatedQuote.userId)
        }
      }
      
      return updatedQuote
    })

    // Create notification for status change (outside transaction to avoid issues)
    try {
      const quoteResult = result
      const { createQuoteNotification } = await import('../notifications')
      
      if (quote.status === 'accepted') {
        await createQuoteNotification(
          quoteResult.userId,
          quoteResult.quoteId,
          'Quote Accepted',
          `Your quote ${quoteResult.quoteId} has been accepted and orders are being processed`,
          true
        )
      } else if (quote.status === 'rejected') {
        await createQuoteNotification(
          quoteResult.userId,
          quoteResult.quoteId,
          'Quote Rejected',
          `Your quote ${quoteResult.quoteId} has been rejected. Please contact us for more information`,
          false
        )
      } else if (quote.status === 'sent') {
        await createQuoteNotification(
          quoteResult.userId,
          quoteResult.quoteId,
          'Quote Available',
          `Your quote ${quoteResult.quoteId} is ready for review`,
          true
        )
      }
      
      console.log(`✅ Notification created for quote ${quoteResult.quoteId} status: ${quote.status}`)
    } catch (notifError) {
      console.error('Error creating quote status notification:', notifError)
    }
    
    const transformed = transformQuote(result)
    
    // Add customer information
    transformed.customer = {
      id: result.user.id,
      first_name: result.user.firstName,
      last_name: result.user.lastName,
      email: result.user.email,
      company: result.user.company
    }

    const { syncInquiryBridgeOnQuoteUpdate } = await import(
      '../services/inquiry-webhook-service'
    )
    syncInquiryBridgeOnQuoteUpdate(quoteId)
    
    return transformed
  } catch (error) {
    console.error('Error updating quote (full):', error)
    return null
  }
}

export async function updateQuoteVehicles(
  quoteId: number,
  vehicles: Array<{
    id?: number
    year: number
    make: string
    model: string
    type?: string
    vin?: string
    condition: string
    transport_type: string
    color?: string
    plate_number?: string
    notes?: string
  }>
): Promise<Quote | null> {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Delete existing vehicles for this quote
      await tx.quoteVehicle.deleteMany({
        where: { quoteId }
      })
      
      // Add new vehicles (only using fields that exist in the schema)
      const vehicleData = vehicles.map(vehicle => ({
        quoteId,
        year: vehicle.year,
        make: vehicle.make,
        model: vehicle.model,
        type: vehicle.type ?? '',
        vin: vehicle.vin || null,
        condition: vehicle.condition.toUpperCase() as any,
        transportType: vehicle.transport_type.toUpperCase() as any
      }))
      
      console.log('Creating vehicles with data:', vehicleData)
      
      await tx.quoteVehicle.createMany({
        data: vehicleData
      })
      
      // Update quote timestamp
      const updatedQuote = await tx.quote.update({
        where: { id: quoteId },
        data: { updatedAt: new Date() },
        include: {
          user: true,
          vehicles: true
        }
      })
      
      return updatedQuote
    })
    
    const transformed = transformQuote(result)
    
    // Add customer information
    transformed.customer = {
      id: result.user.id,
      first_name: result.user.firstName,
      last_name: result.user.lastName,
      email: result.user.email,
      company: result.user.company
    }

    const { syncInquiryBridgeOnQuoteUpdate } = await import(
      '../services/inquiry-webhook-service'
    )
    syncInquiryBridgeOnQuoteUpdate(quoteId)
    
    return transformed
  } catch (error) {
    console.error('Error updating quote vehicles:', error)
    return null
  }
}

export async function bulkUpdateQuoteStatus(
  quoteIds: number[],
  status: 'requested' | 'sent' | 'accepted' | 'rejected',
  adminNotes?: string
): Promise<number> {
  if (quoteIds.length === 0) return 0
  
  try {
    let updatedCount = 0
    
    // Process each quote individually to ensure proper transaction handling
    for (const quoteId of quoteIds) {
      const updated = await updateQuoteStatus(quoteId, status, adminNotes)
      if (updated) updatedCount++
    }
    
    return updatedCount
  } catch (error) {
    console.error('Error bulk updating quotes:', error)
    return 0
  }
}

export async function getQuotesByDateRange(
  startDate: string,
  endDate: string
): Promise<Quote[]> {
  try {
    const quotes = await prisma.quote.findMany({
      where: {
        deletedAt: null,
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      include: {
        user: true,
        vehicles: true,
        // attachments: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    
    return quotes.map(quote => {
      const transformed = transformQuote(quote)
      
      // Add customer information
      transformed.customer = {
        id: quote.user.id,
        first_name: quote.user.firstName,
        last_name: quote.user.lastName,
        email: quote.user.email,
        company: quote.user.company
      }
      
      return transformed
    })
  } catch (error) {
    console.error('Error getting quotes by date range:', error)
    return []
  }
}

const ORDER_ID_START_SEQUENCE = 2500

async function getNextOrderSequence(): Promise<number> {
  const existingOrders = await prisma.order.findMany({
    where: { orderId: { startsWith: 'ORD-' } },
    select: { orderId: true }
  })

  let maxSequence = ORDER_ID_START_SEQUENCE - 1
  for (const order of existingOrders) {
    const match = order.orderId.match(/(\d+)$/)
    if (!match) continue

    const sequence = Number.parseInt(match[1], 10)
    if (!Number.isNaN(sequence) && sequence > maxSequence) {
      maxSequence = sequence
    }
  }

  return maxSequence + 1
}

// Helper function to generate unique order ID
async function generateOrderId(): Promise<string> {
  const nextSequence = await getNextOrderSequence()
  return `ORD-${nextSequence}`
}

// Helper function to transform Prisma quote to legacy format
function transformQuote(quote: any): Quote {
  return {
    ...quote,
    quote_id: quote.quoteId,
    user_id: quote.userId,
    status: quote.status === 'CANCELLED' ? 'CANCELLED' : quote.status.toLowerCase(),
    pickup_address: quote.pickupAddress,
    pickup_city: quote.pickupCity,
    pickup_state: quote.pickupState,
    pickup_zip: quote.pickupZip,
    pickup_date: quote.pickupDate?.toISOString(),
    pickup_contact_name: quote.pickupContactName,
    pickup_contact_phone: quote.pickupContactPhone,
    pickup_contact_email: quote.pickupContactEmail,
    delivery_address: quote.deliveryAddress,
    delivery_city: quote.deliveryCity,
    delivery_state: quote.deliveryState,
    delivery_zip: quote.deliveryZip,
    delivery_date: quote.deliveryDate?.toISOString(),
    delivery_contact_name: quote.deliveryContactName,
    delivery_contact_phone: quote.deliveryContactPhone,
    delivery_contact_email: quote.deliveryContactEmail,
    price_per_vehicle: quote.pricePerVehicle?.toNumber(),
    total_price: quote.totalPrice?.toNumber(),
    valid_until: quote.validUntil?.toISOString(),
    special_instructions: quote.specialInstructions,
    internal_notes: quote.internalNotes,
    requested_at: quote.requestedAt.toISOString(),
    sent_at: quote.sentAt?.toISOString(),
    responded_at: quote.respondedAt?.toISOString(),
    created_at: quote.createdAt.toISOString(),
    updated_at: quote.updatedAt.toISOString(),
    vehicles: quote.vehicles?.map(transformQuoteVehicle),
    orders: quote.orders || [], // Preserve orders data
    carrierQuotes: quote.carrierQuotes || [], // Preserve carrier quotes data
  }
}

// Helper function to transform Prisma quote vehicle to legacy format
function transformQuoteVehicle(vehicle: any): QuoteVehicle {
  return {
    ...vehicle,
    quote_id: vehicle.quoteId,
    condition: vehicle.condition.toLowerCase(),
    transport_type: vehicle.transportType.toLowerCase(),
    created_at: vehicle.createdAt.toISOString()
  }
}


// Helper function to calculate days active
function calculateDaysActive(createdAt: Date): number {
  const now = new Date()
  const created = new Date(createdAt)
  const diffTime = Math.abs(now.getTime() - created.getTime())
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

// Helper function to get status label
function getStatusLabel(status: string): string {
  const statusLabels: Record<string, string> = {
    'REQUESTED': 'New Request',
    'SOURCING_RATES': 'Sourcing Rates',
    'READY_FOR_REVIEW': 'Ready for Review',
    'CARRIER_ASSIGNED': 'Carrier Assigned',
    'SENT': 'Awaiting Response',
    'ACCEPTED': 'Accepted',
    'REJECTED': 'Declined',
    'CANCELLED': 'Cancelled',
    'EXPIRED': 'Expired'
  }
  return statusLabels[status.toUpperCase()] || status
}

// Helper function to get available VAs (admin users)
export async function getAvailableVAs(): Promise<string[]> {
  try {
    const users = await getAvailableVAUsers()
    return users.map((u) => u.name).sort((a, b) => a.localeCompare(b))
  } catch (error) {
    console.error('Error getting available VAs:', error)
    return []
  }
}

export interface VAUserOption {
  id: number
  name: string
  email: string
}

/** Only these admin users appear in the VA dropdown. */
const VA_USER_EMAILS = [
  'abdullah@centralfleet.ca',
  'umair@centralfleet.ca',
] as const

export async function getAvailableVAUsers(): Promise<VAUserOption[]> {
  try {
    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        deletedAt: null,
        portalStatus: 'ACTIVE',
        email: { in: [...VA_USER_EMAILS] },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    })

    return admins.map((admin) => ({
      id: admin.id,
      name: `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || admin.email,
      email: admin.email,
    }))
  } catch (error) {
    console.error('Error getting available VA users:', error)
    return []
  }
}

export async function assignQuoteVA(
  quoteId: number,
  assignedVaUserId: number | null,
): Promise<Quote | null> {
  try {
    if (assignedVaUserId != null) {
      const vaUser = await prisma.user.findFirst({
        where: {
          id: assignedVaUserId,
          role: 'ADMIN',
          deletedAt: null,
          email: { in: [...VA_USER_EMAILS] },
        },
        select: { id: true },
      })
      if (!vaUser) {
        throw new Error('Assigned VA must be Abdullah or Umair')
      }
    }

    const updated = await prisma.quote.update({
      where: { id: quoteId },
      data: {
        assignedVaUserId,
        updatedAt: new Date(),
      },
      include: {
        user: true,
        assignedVaUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        vehicles: true,
        orders: {
          where: { deletedAt: null },
        },
      },
    })

    const transformed = transformQuote(updated)
    transformed.assigned_va = updated.assignedVaUser
      ? `${updated.assignedVaUser.firstName || ''} ${updated.assignedVaUser.lastName || ''}`.trim()
      : 'Unassigned'
    transformed.assigned_va_user_id = updated.assignedVaUserId || null
    transformed.customer = {
      id: updated.user.id,
      name: updated.user.company || `${updated.user.firstName} ${updated.user.lastName}`,
      contact: {
        name: `${updated.user.firstName} ${updated.user.lastName}`,
        email: updated.user.email,
        phone: updated.user.phone || 'N/A',
      },
      company: updated.user.company,
    } as any

    return transformed
  } catch (error) {
    console.error('Error assigning quote VA:', error)
    throw error
  }
}

// Helper function for bulk VA assignment
export async function bulkAssignVA(
  quoteIds: number[],
  assignedVA: string,
  adminNotes?: string
): Promise<number> {
  if (quoteIds.length === 0) return 0
  
  try {
    let assignedVaUserId: number | null = null

    if (assignedVA && assignedVA.toLowerCase() !== 'unassigned') {
      const nameParts = assignedVA.trim().split(/\s+/)
      const firstName = nameParts[0]
      const lastName = nameParts.slice(1).join(' ')
      const vaUser = await prisma.user.findFirst({
        where: {
          role: 'ADMIN',
          deletedAt: null,
          email: { in: [...VA_USER_EMAILS] },
          firstName: { equals: firstName, mode: 'insensitive' },
          ...(lastName
            ? { lastName: { equals: lastName, mode: 'insensitive' } }
            : {}),
        },
        select: { id: true },
      })
      if (!vaUser) {
        console.error(`bulkAssignVA: no admin user found for "${assignedVA}"`)
        return 0
      }
      assignedVaUserId = vaUser.id
    }

    const result = await prisma.quote.updateMany({
      where: {
        id: { in: quoteIds },
        deletedAt: null
      },
      data: {
        assignedVaUserId,
        ...(adminNotes ? { internalNotes: adminNotes } : {}),
        updatedAt: new Date()
      }
    })
    
    return result.count
  } catch (error) {
    console.error('Error bulk assigning VA:', error)
    return 0
  }
}