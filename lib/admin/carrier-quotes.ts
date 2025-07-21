import { prisma } from '@/lib/prisma'

export interface CarrierQuoteFilters {
  status?: string
  date_range?: {
    start: string
    end: string
  }
  sort_by?: 'created_at' | 'total_price' | 'response_time'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface CreateCarrierQuoteData {
  carrierId: string
  quoteId: number
  pricePerVehicle: number
  totalPrice: number
  responseTime: string
  validUntil?: Date
  notes?: string
  estimatedPickupDate?: Date
  estimatedDeliveryDate?: Date
}

export interface CarrierQuoteStatistics {
  totalQuotes: number
  acceptedQuotes: number
  rejectedQuotes: number
  pendingQuotes: number
  averageResponseTime: number
  averagePrice: number
  winRate: number
}

// Get all quotes for a specific carrier
export async function getCarrierQuotes(
  carrierId: string,
  filters: CarrierQuoteFilters = {}
): Promise<{
  quotes: any[]
  total: number
  statistics: CarrierQuoteStatistics
}> {
  try {
    // Build where clause
    const whereClause: any = {}
    
    // Since we don't have a direct carrier_quotes table, we'll find orders with this carrier
    // This is a workaround until proper schema migration
    whereClause.carrierName = {
      not: null
    }
    
    if (filters.date_range) {
      whereClause.createdAt = {
        gte: new Date(filters.date_range.start),
        lte: new Date(filters.date_range.end)
      }
    }
    
    if (filters.status) {
      whereClause.status = filters.status.toUpperCase()
    }
    
    // Build order by clause
    let orderBy: any = {}
    switch (filters.sort_by) {
      case 'created_at':
        orderBy.createdAt = filters.sort_order || 'desc'
        break
      case 'response_time':
        orderBy.createdAt = filters.sort_order || 'desc'
        break
      default:
        orderBy.createdAt = filters.sort_order || 'desc'
    }
    
    // Get orders for this carrier (temporary workaround)
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { carrierName: { contains: carrierId, mode: 'insensitive' } },
          { carrierEmail: { contains: carrierId, mode: 'insensitive' } }
        ]
      },
      include: {
        quote: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                company: true
              }
            },
            vehicles: true
          }
        }
      },
      orderBy,
      take: filters.limit || 50,
      skip: filters.offset || 0
    })
    
    // Get total count
    const total = await prisma.order.count({
      where: {
        OR: [
          { carrierName: { contains: carrierId, mode: 'insensitive' } },
          { carrierEmail: { contains: carrierId, mode: 'insensitive' } }
        ]
      }
    })
    
    // Calculate statistics
    const allOrders = await prisma.order.findMany({
      where: {
        OR: [
          { carrierName: { contains: carrierId, mode: 'insensitive' } },
          { carrierEmail: { contains: carrierId, mode: 'insensitive' } }
        ]
      },
      include: {
        quote: true
      }
    })
    
    const statistics: CarrierQuoteStatistics = {
      totalQuotes: allOrders.length,
      acceptedQuotes: allOrders.filter(o => o.status === 'CONFIRMED').length,
      rejectedQuotes: allOrders.filter(o => o.status === 'CANCELLED').length,
      pendingQuotes: allOrders.filter(o => o.status === 'PENDING').length,
      averageResponseTime: 2.5, // Mock data - would need proper tracking
      averagePrice: allOrders.length > 0 ? 
        allOrders.reduce((sum, o) => sum + (Number(o.quote.totalPrice) || 0), 0) / allOrders.length : 0,
      winRate: allOrders.length > 0 ? 
        (allOrders.filter(o => o.status === 'CONFIRMED').length / allOrders.length) * 100 : 0
    }
    
    // Transform orders to quote format
    const quotes = orders.map(order => ({
      id: order.quote.id,
      quoteId: order.quote.quoteId,
      orderId: order.orderId,
      customerName: `${order.quote.user.firstName} ${order.quote.user.lastName}`,
      customerCompany: order.quote.user.company,
      route: `${order.quote.pickupCity}, ${order.quote.pickupState} → ${order.quote.deliveryCity}, ${order.quote.deliveryState}`,
      totalPrice: order.quote.totalPrice,
      pricePerVehicle: order.quote.pricePerVehicle,
      vehicleCount: order.quote.vehicles.length,
      status: order.status.toLowerCase(),
      requestedAt: order.quote.requestedAt,
      estimatedPickupDate: order.estimatedPickupDate,
      estimatedDeliveryDate: order.estimatedDeliveryDate,
      actualPickupDate: order.actualPickupDate,
      actualDeliveryDate: order.actualDeliveryDate,
      trackingNumber: order.trackingNumber
    }))
    
    return { quotes, total, statistics }
  } catch (error) {
    console.error('Error getting carrier quotes:', error)
    return { quotes: [], total: 0, statistics: {
      totalQuotes: 0,
      acceptedQuotes: 0,
      rejectedQuotes: 0,
      pendingQuotes: 0,
      averageResponseTime: 0,
      averagePrice: 0,
      winRate: 0
    }}
  }
}

// Create a carrier quote response (placeholder for future implementation)
export async function createCarrierQuote(data: CreateCarrierQuoteData): Promise<any | null> {
  try {
    // This would create a carrier quote response in a proper carrier_quotes table
    // For now, we'll update the existing quote with carrier information
    
    const updatedQuote = await prisma.quote.update({
      where: { id: data.quoteId },
      data: {
        pricePerVehicle: data.pricePerVehicle,
        totalPrice: data.totalPrice,
        validUntil: data.validUntil,
        internalNotes: data.notes ? 
          `Carrier Response (${data.carrierId}): ${data.notes}` : undefined,
        sentAt: new Date(),
        status: 'SENT'
      }
    })
    
    return {
      id: updatedQuote.id,
      carrierId: data.carrierId,
      quoteId: data.quoteId,
      pricePerVehicle: data.pricePerVehicle,
      totalPrice: data.totalPrice,
      responseTime: data.responseTime,
      validUntil: data.validUntil,
      notes: data.notes,
      estimatedPickupDate: data.estimatedPickupDate,
      estimatedDeliveryDate: data.estimatedDeliveryDate,
      createdAt: new Date()
    }
  } catch (error) {
    console.error('Error creating carrier quote:', error)
    return null
  }
}

// Get quote statistics for a carrier
export async function getCarrierQuoteStats(carrierId: string): Promise<CarrierQuoteStatistics> {
  try {
    const { statistics } = await getCarrierQuotes(carrierId)
    return statistics
  } catch (error) {
    console.error('Error getting carrier quote stats:', error)
    return {
      totalQuotes: 0,
      acceptedQuotes: 0,
      rejectedQuotes: 0,
      pendingQuotes: 0,
      averageResponseTime: 0,
      averagePrice: 0,
      winRate: 0
    }
  }
}