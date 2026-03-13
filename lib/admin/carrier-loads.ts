import { prisma } from '@/lib/prisma'

export interface CarrierLoadFilters {
  status?: string
  customer?: string
  route?: string
  date_range?: {
    start: string
    end: string
  }
  sort_by?: 'pickup_date' | 'delivery_date' | 'created_at' | 'customer'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface CarrierLoad {
  id: string
  orderId: string
  route: string
  vehicle: string
  status: 'pickup_scheduled' | 'in_transit' | 'delivered' | 'cancelled'
  pickupDate: string
  deliveryDate: string
  eta?: string
  customer: string
  customerEmail?: string
  customerPhone?: string
  vehicleDetails?: {
    year: number
    make: string
    model: string
    vin?: string
    condition: string
    transportType: string
  }
  pricing?: {
    totalPrice: number
    pricePerVehicle: number
  }
  tracking?: {
    currentLocation?: string
    lastUpdate?: string
    milestones?: Array<{
      status: string
      timestamp: string
      location?: string
      notes?: string
    }>
  }
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface CarrierLoadStatistics {
  totalLoads: number
  activeLoads: number
  completedLoads: number
  pendingPickup: number
  inTransit: number
  delivered: number
  cancelled: number
  averageDeliveryTime: number
  onTimeDeliveryRate: number
  totalRevenue: number
}

// Get all active loads for a specific carrier
export async function getCarrierActiveLoads(
  carrierId: string,
  filters: CarrierLoadFilters = {}
): Promise<{
  loads: CarrierLoad[]
  total: number
  statistics: CarrierLoadStatistics
}> {
  try {
    // Build where clause for orders assigned to this carrier
    const whereClause: any = {
      OR: [
        // Match by carrier name or contact info
        { carrierName: { contains: carrierId, mode: 'insensitive' } },
        { carrierEmail: { contains: carrierId, mode: 'insensitive' } },
        // Could also match by carrier ID if we had that field
      ]
    }
    
    // Apply filters
    if (filters.status) {
      const statusMap: Record<string, string> = {
        'pickup_scheduled': 'PENDING',
        'in_transit': 'IN_TRANSIT', 
        'delivered': 'DELIVERED',
        'cancelled': 'CANCELLED'
      }
      whereClause.status = statusMap[filters.status] || filters.status.toUpperCase()
    }
    
    if (filters.customer) {
      whereClause.quote = {
        user: {
          OR: [
            { firstName: { contains: filters.customer, mode: 'insensitive' } },
            { lastName: { contains: filters.customer, mode: 'insensitive' } },
            { company: { contains: filters.customer, mode: 'insensitive' } }
          ]
        }
      }
    }
    
    if (filters.date_range) {
      whereClause.estimatedPickupDate = {
        gte: new Date(filters.date_range.start),
        lte: new Date(filters.date_range.end)
      }
    }
    
    // Build order by clause
    let orderBy: any = {}
    switch (filters.sort_by) {
      case 'pickup_date':
        orderBy.estimatedPickupDate = filters.sort_order || 'desc'
        break
      case 'delivery_date':
        orderBy.estimatedDeliveryDate = filters.sort_order || 'desc'
        break
      case 'customer':
        orderBy.quote = {
          user: {
            firstName: filters.sort_order || 'asc'
          }
        }
        break
      default:
        orderBy.createdAt = filters.sort_order || 'desc'
    }
    
    // Get orders (loads) for this carrier
    const orders = await prisma.order.findMany({
      where: whereClause,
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
      where: whereClause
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
    
    const statistics: CarrierLoadStatistics = {
      totalLoads: allOrders.length,
      activeLoads: allOrders.filter(o => ['PENDING', 'CONFIRMED', 'IN_TRANSIT'].includes(o.status)).length,
      completedLoads: allOrders.filter(o => o.status === 'DELIVERED').length,
      pendingPickup: allOrders.filter(o => o.status === 'PENDING').length,
      inTransit: allOrders.filter(o => o.status === 'IN_TRANSIT').length,
      delivered: allOrders.filter(o => o.status === 'DELIVERED').length,
      cancelled: allOrders.filter(o => o.status === 'CANCELLED').length,
      averageDeliveryTime: calculateAverageDeliveryTime(allOrders),
      onTimeDeliveryRate: calculateOnTimeRate(allOrders),
      totalRevenue: allOrders.reduce((sum, o) => sum + (Number(o.quote.totalPrice) || 0), 0)
    }
    
    // Transform orders to load format
    const loads: CarrierLoad[] = orders.map(order => ({
      id: order.id.toString(),
      orderId: order.orderId,
      route: `${order.quote.pickupCity}, ${order.quote.pickupState} → ${order.quote.deliveryCity}, ${order.quote.deliveryState}`,
      vehicle: order.quote.vehicles.length > 0 ? 
        `${order.quote.vehicles[0].year} ${order.quote.vehicles[0].make} ${order.quote.vehicles[0].model}${order.quote.vehicles[0].type ? ` ${order.quote.vehicles[0].type}` : ''}`.trim() : 
        'Vehicle details not specified',
      status: mapOrderStatusToLoadStatus(order.status),
      pickupDate: order.estimatedPickupDate?.toISOString().split('T')[0] || order.quote.pickupDate?.toISOString().split('T')[0] || '',
      deliveryDate: order.estimatedDeliveryDate?.toISOString().split('T')[0] || order.quote.deliveryDate?.toISOString().split('T')[0] || '',
      eta: order.estimatedDeliveryDate?.toISOString(),
      customer: order.quote.user.company || `${order.quote.user.firstName} ${order.quote.user.lastName}`,
      customerEmail: order.quote.user.email,
      customerPhone: order.quote.pickupContactPhone || '',
      vehicleDetails: order.quote.vehicles.length > 0 ? {
        year: order.quote.vehicles[0].year,
        make: order.quote.vehicles[0].make,
        model: order.quote.vehicles[0].model,
        vin: order.quote.vehicles[0].vin || '',
        condition: order.quote.vehicles[0].condition.toLowerCase(),
        transportType: order.quote.vehicles[0].transportType.toLowerCase()
      } : undefined,
      pricing: {
        totalPrice: Number(order.quote.totalPrice) || 0,
        pricePerVehicle: Number(order.quote.pricePerVehicle) || 0
      },
      tracking: {
        currentLocation: order.status === 'IN_TRANSIT' ? 'En route' : undefined,
        lastUpdate: order.updatedAt.toISOString(),
        milestones: generateTrackingMilestones(order)
      },
      notes: '',
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString()
    }))
    
    return { loads, total, statistics }
  } catch (error) {
    console.error('Error getting carrier active loads:', error)
    return { 
      loads: [], 
      total: 0, 
      statistics: {
        totalLoads: 0,
        activeLoads: 0,
        completedLoads: 0,
        pendingPickup: 0,
        inTransit: 0,
        delivered: 0,
        cancelled: 0,
        averageDeliveryTime: 0,
        onTimeDeliveryRate: 0,
        totalRevenue: 0
      }
    }
  }
}

// Helper function to map order status to load status
function mapOrderStatusToLoadStatus(orderStatus: string): CarrierLoad['status'] {
  switch (orderStatus) {
    case 'PENDING':
    case 'CONFIRMED':
      return 'pickup_scheduled'
    case 'IN_TRANSIT':
      return 'in_transit'
    case 'DELIVERED':
      return 'delivered'
    case 'CANCELLED':
      return 'cancelled'
    default:
      return 'pickup_scheduled'
  }
}

// Helper function to calculate average delivery time
function calculateAverageDeliveryTime(orders: any[]): number {
  const deliveredOrders = orders.filter(o => 
    o.status === 'DELIVERED' && 
    o.actualPickupDate && 
    o.actualDeliveryDate
  )
  
  if (deliveredOrders.length === 0) return 0
  
  const totalDays = deliveredOrders.reduce((sum, order) => {
    const pickupDate = new Date(order.actualPickupDate!)
    const deliveryDate = new Date(order.actualDeliveryDate!)
    const diffTime = Math.abs(deliveryDate.getTime() - pickupDate.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return sum + diffDays
  }, 0)
  
  return Math.round(totalDays / deliveredOrders.length * 10) / 10
}

// Helper function to calculate on-time delivery rate
function calculateOnTimeRate(orders: any[]): number {
  const deliveredOrders = orders.filter(o => 
    o.status === 'DELIVERED' && 
    o.estimatedDeliveryDate && 
    o.actualDeliveryDate
  )
  
  if (deliveredOrders.length === 0) return 0
  
  const onTimeDeliveries = deliveredOrders.filter(order => {
    const estimated = new Date(order.estimatedDeliveryDate!)
    const actual = new Date(order.actualDeliveryDate!)
    return actual <= estimated
  })
  
  return Math.round((onTimeDeliveries.length / deliveredOrders.length) * 100 * 10) / 10
}

// Helper function to generate tracking milestones
function generateTrackingMilestones(order: any): Array<{
  status: string
  timestamp: string
  location?: string
  notes?: string
}> {
  const milestones = []
  
  milestones.push({
    status: 'Order Created',
    timestamp: order.createdAt.toISOString(),
    notes: 'Order assigned to carrier'
  })
  
  if (order.status !== 'PENDING') {
    milestones.push({
      status: 'Order Confirmed', 
      timestamp: order.updatedAt.toISOString(),
      notes: 'Carrier confirmed pickup'
    })
  }
  
  if (order.actualPickupDate) {
    milestones.push({
      status: 'Vehicle Picked Up',
      timestamp: order.actualPickupDate.toISOString(),
      location: `${order.quote.pickupCity}, ${order.quote.pickupState}`,
      notes: 'Vehicle loaded for transport'
    })
  }
  
  if (order.status === 'IN_TRANSIT') {
    milestones.push({
      status: 'In Transit',
      timestamp: order.updatedAt.toISOString(),
      notes: 'Vehicle in transit to destination'
    })
  }
  
  if (order.actualDeliveryDate) {
    milestones.push({
      status: 'Delivered',
      timestamp: order.actualDeliveryDate.toISOString(),
      location: `${order.quote.deliveryCity}, ${order.quote.deliveryState}`,
      notes: 'Vehicle delivered successfully'
    })
  }
  
  return milestones.reverse() // Most recent first
}