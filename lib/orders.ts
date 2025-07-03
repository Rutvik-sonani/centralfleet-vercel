import { prisma } from './prisma'
import { Prisma, Order as PrismaOrder } from '@prisma/client'

export interface Order extends PrismaOrder {
  vehicle_id?: number
  vehicle?: QuoteVehicle // The specific vehicle for this order
  quote?: {
    id: number
    quoteId: string
    pickupAddress: string
    pickupCity: string
    pickupState: string
    pickupZip: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    deliveryZip: string
    totalPrice?: number
    vehicles?: QuoteVehicle[]
  }
  user?: {
    id: number
    firstName: string
    lastName: string
    email: string
    company: string
  }
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
}

export interface QuoteVehicle {
  id: number
  vin?: string
  year: number
  make: string
  model: string
  condition: string
  transportType: string
}

export interface CreateOrderData {
  quote_id: number
  user_id: number
  vehicle_id?: number // Track which specific vehicle this order is for
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  carrier_email?: string
  estimated_pickup_date?: string
  estimated_delivery_date?: string
}

export interface UpdateOrderData {
  status?: 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled'
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  carrier_email?: string
  tracking_number?: string
  estimated_pickup_date?: string
  actual_pickup_date?: string
  estimated_delivery_date?: string
  actual_delivery_date?: string
}

// Helper function to generate unique order ID
async function generateOrderId(): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  
  // Find the highest order number for today
  const lastOrder = await prisma.order.findFirst({
    where: {
      orderId: {
        startsWith: `ORD-${today}-`
      }
    },
    orderBy: {
      orderId: 'desc'
    }
  })
  
  let counter = 1
  if (lastOrder) {
    const lastNumber = parseInt(lastOrder.orderId.slice(-4))
    counter = lastNumber + 1
  }
  
  return `ORD-${today}-${counter.toString().padStart(4, '0')}`
}

// Function to create multiple orders for each vehicle in a quote
export async function createOrdersForQuote(quoteId: number, userId: number): Promise<Order[]> {
  try {
    console.log('DB: Starting creation of multiple orders for quote:', quoteId)
    
    const result = await prisma.$transaction(async (tx) => {
      // Get the quote with vehicles
      const quote = await tx.quote.findUnique({
        where: { id: quoteId },
        include: {
          vehicles: true
        }
      })
      
      if (!quote || !quote.vehicles) {
        throw new Error('Quote not found or has no vehicles')
      }
      
      console.log(`DB: Creating orders for ${quote.vehicles.length} vehicles`)
      
      // Create one order per vehicle
      const orders = await Promise.all(
        quote.vehicles.map(async (vehicle) => {
          const orderId = await generateOrderId()
          
          console.log(`DB: Creating order ${orderId} for vehicle ${vehicle.id} (${vehicle.year} ${vehicle.make} ${vehicle.model})`)
          
          return tx.order.create({
            data: {
              orderId,
              quoteId: quote.id,
              userId: userId,
              vehicleId: vehicle.id
            }
          })
        })
      )
      
      console.log(`DB: Successfully created ${orders.length} orders`)
      return orders
    })
    
    // Fetch the complete orders with relations
    const completeOrders = await Promise.all(
      result.map(order => getOrderById(order.id))
    )
    
    return completeOrders.filter(order => order !== null) as Order[]
  } catch (error) {
    console.error('Error creating orders for quote:', error)
    console.error('Error details:', error.message)
    if (error.stack) {
      console.error('Error stack:', error.stack)
    }
    return []
  }
}

export async function createOrder(data: CreateOrderData): Promise<Order | null> {
  try {
    console.log('DB: Starting order creation transaction')
    
    const result = await prisma.$transaction(async (tx) => {
      // Generate unique order ID
      console.log('DB: Generating order ID')
      const orderId = await generateOrderId()
      console.log('DB: Generated order ID:', orderId)
      
      // Create order
      console.log('DB: Creating order with data:', {
        orderId,
        quoteId: data.quote_id,
        userId: data.user_id
      })
      
      const order = await tx.order.create({
        data: {
          orderId,
          quoteId: data.quote_id,
          userId: data.user_id,
          vehicleId: data.vehicle_id,
          carrierName: data.carrier_name,
          carrierContact: data.carrier_contact,
          carrierPhone: data.carrier_phone,
          carrierEmail: data.carrier_email,
          estimatedPickupDate: data.estimated_pickup_date ? new Date(data.estimated_pickup_date) : null,
          estimatedDeliveryDate: data.estimated_delivery_date ? new Date(data.estimated_delivery_date) : null
        }
      })
      
      console.log('DB: Order created successfully with ID:', order.id)
      return order
    })
    
    console.log('DB: Transaction completed successfully')
    
    // Fetch the complete order with relations
    const completeOrder = await getOrderById(result.id)
    return completeOrder
  } catch (error) {
    console.error('Error creating order:', error)
    console.error('Error details:', error.message)
    if (error.stack) {
      console.error('Error stack:', error.stack)
    }
    return null
  }
}

export async function getOrdersByUserId(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
  }
): Promise<{ orders: Order[]; total: number }> {
  try {
    const whereClause: Prisma.OrderWhereInput = {
      userId
    }
    
    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }
    
    // Add search functionality
    if (options?.search) {
      whereClause.OR = [
        { orderId: { contains: options.search, mode: 'insensitive' } },
        { trackingNumber: { contains: options.search, mode: 'insensitive' } },
        { carrierName: { contains: options.search, mode: 'insensitive' } },
        { quote: { vehicles: { some: { vin: { contains: options.search, mode: 'insensitive' } } } } },
        { quote: { vehicles: { some: { make: { contains: options.search, mode: 'insensitive' } } } } },
        { quote: { vehicles: { some: { model: { contains: options.search, mode: 'insensitive' } } } } },
        { vehicle: { vin: { contains: options.search, mode: 'insensitive' } } },
        { vehicle: { make: { contains: options.search, mode: 'insensitive' } } },
        { vehicle: { model: { contains: options.search, mode: 'insensitive' } } }
      ]
    }
    
    // Get total count for pagination
    const total = await prisma.order.count({ where: whereClause })
    
    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        quote: {
          include: {
            vehicles: true
          }
        },
        vehicle: true, // Include the specific vehicle for this order
        user: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: options?.limit,
      skip: options?.offset
    })
    
    return {
      orders: orders.map(transformOrder),
      total
    }
  } catch (error) {
    console.error('Error getting orders by user ID:', error)
    return { orders: [], total: 0 }
  }
}

export async function getOrderById(id: number): Promise<Order | null> {
  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        quote: {
          include: {
            vehicles: true
          }
        },
        vehicle: true, // Include the specific vehicle for this order
        user: true
      }
    })
    
    if (!order) return null
    
    const transformedOrder = transformOrder(order)
    
    // Add customer information for backward compatibility
    transformedOrder.customer = {
      id: order.user.id,
      first_name: order.user.firstName,
      last_name: order.user.lastName,
      email: order.user.email,
      company: order.user.company
    }
    
    return transformedOrder
  } catch (error) {
    console.error('Error getting order by ID:', error)
    return null
  }
}

export async function getOrderByOrderId(orderId: string): Promise<Order | null> {
  try {
    const order = await prisma.order.findUnique({
      where: { orderId },
      include: {
        quote: {
          include: {
            vehicles: true
          }
        },
        vehicle: true, // Include the specific vehicle for this order
        user: true
      }
    })
    
    if (!order) return null
    
    const transformedOrder = transformOrder(order)
    
    // Add customer information for backward compatibility
    transformedOrder.customer = {
      id: order.user.id,
      first_name: order.user.firstName,
      last_name: order.user.lastName,
      email: order.user.email,
      company: order.user.company
    }
    
    return transformedOrder
  } catch (error) {
    console.error('Error getting order by order ID:', error)
    return null
  }
}

export async function updateOrderStatus(
  id: number,
  data: UpdateOrderData
): Promise<Order | null> {
  try {
    // Prepare update data
    const updateData: Prisma.OrderUpdateInput = {}
    
    if (data.status) {
      updateData.status = data.status.toUpperCase() as any
    }
    
    if (data.carrier_name !== undefined) {
      updateData.carrierName = data.carrier_name
    }
    
    if (data.carrier_contact !== undefined) {
      updateData.carrierContact = data.carrier_contact
    }
    
    if (data.carrier_phone !== undefined) {
      updateData.carrierPhone = data.carrier_phone
    }
    
    if (data.carrier_email !== undefined) {
      updateData.carrierEmail = data.carrier_email
    }
    
    if (data.tracking_number !== undefined) {
      updateData.trackingNumber = data.tracking_number
    }
    
    if (data.estimated_pickup_date !== undefined) {
      updateData.estimatedPickupDate = data.estimated_pickup_date ? new Date(data.estimated_pickup_date) : null
    }
    
    if (data.actual_pickup_date !== undefined) {
      updateData.actualPickupDate = data.actual_pickup_date ? new Date(data.actual_pickup_date) : null
    }
    
    if (data.estimated_delivery_date !== undefined) {
      updateData.estimatedDeliveryDate = data.estimated_delivery_date ? new Date(data.estimated_delivery_date) : null
    }
    
    if (data.actual_delivery_date !== undefined) {
      updateData.actualDeliveryDate = data.actual_delivery_date ? new Date(data.actual_delivery_date) : null
    }
    
    // Update the order
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: updateData
    })
    
    // If order status is changed to delivered, automatically create an invoice
    if (data.status && data.status.toLowerCase() === 'delivered') {
      try {
        const { createInvoiceForOrder } = await import('./invoices')
        await createInvoiceForOrder(id)
        console.log('Invoice automatically created for delivered order:', id)
      } catch (error) {
        console.error('Error creating automatic invoice for order:', id, error)
      }
    }

    // Create notification for order status change
    if (data.status) {
      try {
        const orderForNotification = await getOrderById(id)
        if (orderForNotification) {
          const { createOrderUpdateNotification, createDeliveryNotification } = await import('./notifications')
          
          const statusMessages = {
            'confirmed': 'Your order has been confirmed and is being prepared for pickup',
            'in_transit': 'Your vehicle is now in transit to the destination',
            'delivered': 'Your vehicle has been successfully delivered',
            'cancelled': 'Your order has been cancelled. Please contact us for more information'
          }
          
          const isImportant = ['delivered', 'cancelled'].includes(data.status.toLowerCase())
          const title = data.status.toLowerCase() === 'delivered' ? 'Order Delivered' : 'Order Update'
          const message = statusMessages[data.status.toLowerCase() as keyof typeof statusMessages] || 
                         `Your order ${orderForNotification.orderId} status has been updated to ${data.status}`
          
          if (data.status.toLowerCase() === 'delivered') {
            await createDeliveryNotification(
              orderForNotification.userId,
              orderForNotification.orderId,
              title,
              message,
              isImportant
            )
          } else {
            await createOrderUpdateNotification(
              orderForNotification.userId,
              orderForNotification.orderId,
              title,
              message,
              isImportant
            )
          }
          
          console.log(`✅ Notification created for order ${orderForNotification.orderId} status: ${data.status}`)
        }
      } catch (notifError) {
        console.error('Error creating order status notification:', notifError)
      }
    }
    
    return await getOrderById(id)
  } catch (error) {
    console.error('Error updating order:', error)
    return null
  }
}

export async function getOrderSummary(userId: number) {
  try {
    const [
      totalOrders,
      pendingOrders,
      inTransitOrders,
      deliveredOrders,
      ordersThisMonth
    ] = await Promise.all([
      prisma.order.count({ where: { userId } }),
      prisma.order.count({ where: { userId, status: 'PENDING' } }),
      prisma.order.count({ where: { userId, status: 'IN_TRANSIT' } }),
      prisma.order.count({ where: { userId, status: 'DELIVERED' } }),
      prisma.order.count({
        where: {
          userId,
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        }
      })
    ])
    
    return {
      total_orders: totalOrders,
      pending_orders: pendingOrders,
      in_transit_orders: inTransitOrders,
      delivered_orders: deliveredOrders,
      orders_this_month: ordersThisMonth
    }
  } catch (error) {
    console.error('Error getting order summary:', error)
    return {
      total_orders: 0,
      pending_orders: 0,
      in_transit_orders: 0,
      delivered_orders: 0,
      orders_this_month: 0
    }
  }
}

// Helper function to transform Prisma order to legacy format
function transformOrder(order: any): Order {
  return {
    ...order,
    order_id: order.orderId,
    quote_id: order.quoteId,
    user_id: order.userId,
    vehicle_id: order.vehicleId,
    status: order.status.toLowerCase(),
    carrier_name: order.carrierName,
    carrier_contact: order.carrierContact,
    carrier_phone: order.carrierPhone,
    carrier_email: order.carrierEmail,
    tracking_number: order.trackingNumber,
    estimated_pickup_date: order.estimatedPickupDate?.toISOString(),
    actual_pickup_date: order.actualPickupDate?.toISOString(),
    estimated_delivery_date: order.estimatedDeliveryDate?.toISOString(),
    actual_delivery_date: order.actualDeliveryDate?.toISOString(),
    created_at: order.createdAt.toISOString(),
    updated_at: order.updatedAt.toISOString(),
    vehicle: order.vehicle ? transformQuoteVehicle(order.vehicle) : undefined, // Include specific vehicle
    quote: order.quote ? {
      ...order.quote,
      vehicles: order.quote.vehicles?.map(transformQuoteVehicle)
    } : undefined
  }
}

// Helper function to transform quote vehicle for consistency
function transformQuoteVehicle(vehicle: any): QuoteVehicle {
  return {
    ...vehicle,
    condition: vehicle.condition.toLowerCase(),
    transportType: vehicle.transportType.toLowerCase()
  }
}