import { prisma, setMiddlewareBypass } from '../prisma'
import { Prisma } from '@prisma/client'
import { Order } from '../orders'
import { logStatusChange } from './order-notes'

export interface AdminOrderFilters {
  status?: string
  user_id?: number
  quote_id?: string
  date_range?: {
    start: string
    end: string
  }
  search?: string
  sort_by?: 'created_at' | 'updated_at' | 'order_id' | 'status'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface OrderStats {
  total_orders: number
  pending_orders: number
  confirmed_orders: number
  in_transit_orders: number
  delivered_orders: number
  cancelled_orders: number
  orders_this_month: number
  delivery_rate: number
}

export async function getAllOrders(filters: AdminOrderFilters = {}): Promise<{
  orders: Order[]
  total: number
}> {
  try {
    // Build where clause
    const whereClause: Prisma.OrderWhereInput = {}
    
    if (filters.status) {
      whereClause.status = filters.status.toUpperCase() as any
    }
    
    if (filters.user_id) {
      whereClause.userId = filters.user_id
    }
    
    if (filters.quote_id) {
      whereClause.quote = {
        quoteId: filters.quote_id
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
        { orderId: { contains: filters.search, mode: 'insensitive' } },
        { user: { firstName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { lastName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
        { user: { company: { contains: filters.search, mode: 'insensitive' } } },
        { carrierName: { contains: filters.search, mode: 'insensitive' } },
        { trackingNumber: { contains: filters.search, mode: 'insensitive' } }
      ]
    }
    
    // Build order by clause
    const orderBy: Prisma.OrderOrderByWithRelationInput = {}
    const sortBy = filters.sort_by || 'created_at'
    const sortOrder = filters.sort_order || 'desc'
    
    switch (sortBy) {
      case 'created_at':
        orderBy.createdAt = sortOrder
        break
      case 'updated_at':
        orderBy.updatedAt = sortOrder
        break
      case 'order_id':
        orderBy.orderId = sortOrder
        break
      case 'status':
        orderBy.status = sortOrder
        break
      default:
        orderBy.createdAt = sortOrder
    }
    
    // Get total count
    const total = await prisma.order.count({ where: whereClause })
    
    // Get orders with pagination
    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        user: true,
        quote: {
          include: {
            vehicles: true
          }
        },
        invoices: true // Include the invoices for this order
      },
      orderBy,
      take: filters.limit,
      skip: filters.offset
    })
    
    // Transform orders to legacy format
    const transformedOrders = orders.map(order => {
      const transformed = transformOrder(order)
      
      // Add customer information
      transformed.customer = {
        id: order.user.id,
        first_name: order.user.firstName,
        last_name: order.user.lastName,
        email: order.user.email,
        company: order.user.company
      }
      
      return transformed
    })
    
    return { orders: transformedOrders, total }
  } catch (error) {
    console.error('Error getting all orders:', error)
    return { orders: [], total: 0 }
  }
}

export async function getOrderStats(filters?: {
  quote_id?: string
  status?: string
  search?: string
  user_id?: number
}): Promise<OrderStats> {
  try {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)
    
    // Build where clause for filtering
    const whereClause: Prisma.OrderWhereInput = {}
    
    if (filters?.quote_id) {
      whereClause.quote = {
        quoteId: filters.quote_id
      }
    }
    
    if (filters?.status && filters.status !== 'all') {
      whereClause.status = filters.status.toUpperCase() as any
    }
    
    if (filters?.user_id) {
      whereClause.userId = filters.user_id
    }
    
    // Add search functionality
    if (filters?.search) {
      whereClause.OR = [
        { orderId: { contains: filters.search, mode: 'insensitive' } },
        { user: { firstName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { lastName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
        { user: { company: { contains: filters.search, mode: 'insensitive' } } },
        { carrierName: { contains: filters.search, mode: 'insensitive' } },
        { trackingNumber: { contains: filters.search, mode: 'insensitive' } }
      ]
    }

    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      inTransitOrders,
      deliveredOrders,
      cancelledOrders,
      ordersThisMonth,
      deliveredOrdersCount
    ] = await Promise.all([
      prisma.order.count({ where: whereClause }),
      prisma.order.count({ where: { ...whereClause, status: 'PENDING' } }),
      prisma.order.count({ where: { ...whereClause, status: 'CONFIRMED' } }),
      prisma.order.count({ where: { ...whereClause, status: 'IN_TRANSIT' } }),
      prisma.order.count({ where: { ...whereClause, status: 'DELIVERED' } }),
      prisma.order.count({ where: { ...whereClause, status: 'CANCELLED' } }),
      prisma.order.count({
        where: {
          ...whereClause,
          createdAt: { gte: startOfMonth }
        }
      }),
      prisma.order.count({
        where: {
          ...whereClause,
          status: 'DELIVERED',
          createdAt: { gte: startOfMonth }
        }
      })
    ])
    
    const deliveryRate = ordersThisMonth > 0 ? Math.round((deliveredOrdersCount / ordersThisMonth) * 100) : 0
    
    return {
      total_orders: totalOrders,
      pending_orders: pendingOrders,
      confirmed_orders: confirmedOrders,
      in_transit_orders: inTransitOrders,
      delivered_orders: deliveredOrders,
      cancelled_orders: cancelledOrders,
      orders_this_month: ordersThisMonth,
      delivery_rate: deliveryRate
    }
  } catch (error) {
    console.error('Error getting order stats:', error)
    return {
      total_orders: 0,
      pending_orders: 0,
      confirmed_orders: 0,
      in_transit_orders: 0,
      delivered_orders: 0,
      cancelled_orders: 0,
      orders_this_month: 0,
      delivery_rate: 0
    }
  }
}

export async function updateOrderCarrier(
  orderId: number,
  carrierData: {
    carrier_name: string
    carrier_contact?: string
    carrier_phone?: string
    carrier_email?: string
    carrier_id?: string
  }
): Promise<Order | null> {
  try {
    // Temporarily disable middleware for carrier updates to prevent query spam
    setMiddlewareBypass(true)
    // First get the order to find the associated quote
    const currentOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { 
        quote: {
          include: {
            vehicles: true
          }
        }
      }
    })
    
    if (!currentOrder || !currentOrder.quote) {
      console.error('Order or quote not found for carrier update')
      return null
    }
    
    let carrierId: string | null = null
    let assignedCarrierQuoteId: string | null = null
    let carrierCost: number | null = null
    let carrierCostPerVehicle: number | null = null
    let margin: number | null = null
    let marginPercentage: number | null = null
    
    // Try to find the carrier and carrier quote to link properly
    if (carrierData.carrier_id) {
      // Validate that the carrier_id actually exists in the database
      const existingCarrier = await prisma.carrier.findUnique({
        where: { id: carrierData.carrier_id }
      })
      
      if (existingCarrier) {
        carrierId = carrierData.carrier_id
        console.log(`✅ Using existing carrier ID: ${carrierId}`)
      } else {
        console.warn(`⚠️ Carrier ID ${carrierData.carrier_id} not found in database, falling back to name lookup`)
        // Fall back to name-based lookup if carrier_id doesn't exist
        const carrier = await prisma.carrier.findFirst({
          where: {
            name: {
              contains: carrierData.carrier_name,
              mode: 'insensitive'
            }
          }
        })
        
        if (carrier) {
          carrierId = carrier.id
          console.log(`✅ Found carrier by name: ${carrier.name} (ID: ${carrierId})`)
        } else {
          console.log(`ℹ️ No matching carrier found for name: ${carrierData.carrier_name}`)
        }
      }
    } else {
      // Try to find carrier by name
      const carrier = await prisma.carrier.findFirst({
        where: {
          name: {
            contains: carrierData.carrier_name,
            mode: 'insensitive'
          }
        }
      })
      
      if (carrier) {
        carrierId = carrier.id
        console.log(`✅ Found carrier by name: ${carrier.name} (ID: ${carrierId})`)
      } else {
        console.log(`ℹ️ No matching carrier found for name: ${carrierData.carrier_name}`)
      }
    }
    
    // If we found a carrier, look for associated carrier quote and calculate per-vehicle costs
    if (carrierId) {
      const carrierQuote = await prisma.carrierQuote.findFirst({
        where: {
          quoteId: currentOrder.quoteId,
          carrierId: carrierId,
          status: { in: ['RECEIVED', 'APPROVED'] }
        }
      })
      
      if (carrierQuote) {
        assignedCarrierQuoteId = carrierQuote.id
        
        // Calculate per-vehicle carrier cost based on quote vehicles
        const totalCarrierCost = Number(carrierQuote.carrierAmount)
        const vehicleCount = currentOrder.quote.vehicles.length || 1
        carrierCostPerVehicle = Math.round(totalCarrierCost / vehicleCount)
        carrierCost = carrierCostPerVehicle // For single vehicle orders, these are the same
        
        // Calculate margin if customer pricing exists
        if (currentOrder.customerPrice || currentOrder.pricePerVehicle) {
          const customerPrice = Number(currentOrder.customerPrice || currentOrder.pricePerVehicle || 0)
          if (customerPrice > 0) {
            margin = customerPrice - carrierCostPerVehicle
            marginPercentage = Math.round((margin / customerPrice) * 100)
          }
        }
        
        // Mark this carrier quote as assigned
        await prisma.carrierQuote.update({
          where: { id: carrierQuote.id },
          data: {
            assignedToQuote: true,
            assignmentPriority: 1
          }
        })
        
        console.log(`✅ Linked order ${orderId} to carrier ${carrierId} via carrier quote ${carrierQuote.id}`)
        console.log(`✅ Calculated per-vehicle carrier cost: $${carrierCostPerVehicle} (total: $${totalCarrierCost}, vehicles: ${vehicleCount})`)
      }
    }
    
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        carrierName: carrierData.carrier_name,
        carrierContact: carrierData.carrier_contact,
        carrierPhone: carrierData.carrier_phone,
        carrierEmail: carrierData.carrier_email,
        carrierId: carrierId,
        assignedCarrierQuoteId: assignedCarrierQuoteId,
        carrierSelectionMethod: carrierId ? 'assigned' : 'manual',
        carrierCost: carrierCost,
        carrierCostPerVehicle: carrierCostPerVehicle,
        margin: margin,
        marginPercentage: marginPercentage
      },
      include: {
        user: true,
        quote: {
          include: {
            vehicles: true
          }
        },
        invoices: true, // Include the invoices for this order
        assignedCarrierQuote: {
          include: {
            carrier: true
          }
        }
      }
    })
    
    const transformed = transformOrder(updatedOrder)
    
    // Add customer information
    transformed.customer = {
      id: updatedOrder.user.id,
      first_name: updatedOrder.user.firstName,
      last_name: updatedOrder.user.lastName,
      email: updatedOrder.user.email,
      company: updatedOrder.user.company
    }
    
    return transformed
  } catch (error) {
    console.error('Error updating order carrier:', error)
    return null
  } finally {
    // Re-enable middleware after carrier update
    setMiddlewareBypass(false)
  }
}

export async function updateOrderStatus(
  orderId: number,
  status: 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled',
  trackingData?: {
    tracking_number?: string
    estimated_pickup_date?: string
    actual_pickup_date?: string
    estimated_delivery_date?: string
    actual_delivery_date?: string
  },
  authorId?: number,
  authorName?: string,
  dispatchInstructions?: string
): Promise<Order | null> {
  try {
    // Get current order to log the status change
    const currentOrder = await prisma.order.findUnique({
      where: { id: orderId }
    })

    if (!currentOrder) {
      return null
    }

    const oldStatus = currentOrder.status.toLowerCase()
    
    // Convert lowercase status to proper OrderStatus enum
    const statusMap: Record<string, 'PENDING' | 'CONFIRMED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED'> = {
      'pending': 'PENDING',
      'confirmed': 'CONFIRMED',
      'in_transit': 'IN_TRANSIT',
      'delivered': 'DELIVERED',
      'cancelled': 'CANCELLED'
    }
    
    const updateData: Prisma.OrderUpdateInput = {
      status: statusMap[status]
    }
    
    // Add dispatch instructions if provided
    if (dispatchInstructions !== undefined) {
      // updateData.dispatchInstructions = dispatchInstructions
    }
    
    if (trackingData) {
      if (trackingData.tracking_number !== undefined) {
        updateData.trackingNumber = trackingData.tracking_number
      }
      if (trackingData.estimated_pickup_date !== undefined) {
        updateData.estimatedPickupDate = trackingData.estimated_pickup_date ? new Date(trackingData.estimated_pickup_date) : null
      }
      if (trackingData.actual_pickup_date !== undefined) {
        if (trackingData.actual_pickup_date) {
          // Parse as local time to prevent timezone conversion issues
          const dateTimeStr = trackingData.actual_pickup_date
          // Create date by parsing components to avoid timezone interpretation
          const [datePart, timePart] = dateTimeStr.split('T')
          const [year, month, day] = datePart.split('-').map(Number)
          const [hour, minute] = timePart.split(':').map(Number)
          updateData.actualPickupDate = new Date(year, month - 1, day, hour, minute)
        } else {
          updateData.actualPickupDate = null
        }
      }
      if (trackingData.estimated_delivery_date !== undefined) {
        updateData.estimatedDeliveryDate = trackingData.estimated_delivery_date ? new Date(trackingData.estimated_delivery_date) : null
      }
      if (trackingData.actual_delivery_date !== undefined) {
        if (trackingData.actual_delivery_date) {
          // Parse as local time to prevent timezone conversion issues
          const dateTimeStr = trackingData.actual_delivery_date
          // Create date by parsing components to avoid timezone interpretation
          const [datePart, timePart] = dateTimeStr.split('T')
          const [year, month, day] = datePart.split('-').map(Number)
          const [hour, minute] = timePart.split(':').map(Number)
          updateData.actualDeliveryDate = new Date(year, month - 1, day, hour, minute)
        } else {
          updateData.actualDeliveryDate = null
        }
      }
    }
    
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: {
        user: true,
        quote: {
          include: {
            vehicles: true
          }
        },
        invoices: true // Include the invoices for this order
      }
    })

    // Create invoice when order is dispatched (status changed to 'confirmed')
    if (status === 'confirmed') {
      try {
        // First delete any existing draft invoices for this order
        const { deleteDraftInvoiceForOrder } = await import('../invoices')
        await deleteDraftInvoiceForOrder(orderId)
        console.log(`Draft invoice deleted for order ${updatedOrder.orderId}`)
        
        // Then create the actual invoice
        const { createInvoiceForOrder } = await import('../invoices')
        const invoice = await createInvoiceForOrder(orderId)
        console.log(`Invoice created during dispatch for order ${updatedOrder.orderId}: ${invoice?.invoiceId}`)
      } catch (invoiceError) {
        console.error(`Error creating invoice during dispatch for order ${updatedOrder.orderId}:`, invoiceError)
        // Don't fail the status update if invoice creation fails
      }
    }

    // Create notification for order status change
    try {
      const { createOrderUpdateNotification, createDeliveryNotification } = await import('../notifications')
      
      const statusMessages = {
        'confirmed': 'Your order has been confirmed and is being prepared for pickup',
        'in_transit': 'Your vehicle is now in transit to the destination',
        'delivered': 'Your vehicle has been successfully delivered',
        'cancelled': 'Your order has been cancelled. Please contact us for more information'
      }
      
      const isImportant = ['delivered', 'cancelled'].includes(status.toLowerCase())
      const title = status.toLowerCase() === 'delivered' ? 'Order Delivered' : 
                   status.toLowerCase() === 'cancelled' ? 'Order Cancelled' : 'Order Update'
      const message = statusMessages[status.toLowerCase() as keyof typeof statusMessages] || 
                     `Your order ${updatedOrder.orderId} status has been updated to ${status}`
      
      // Get order details for email
      const orderDetails = {
        vehicle: updatedOrder.quote?.vehicles?.map(v => `${v.year} ${v.make} ${v.model}`).join(', ') || 'Vehicle',
        pickupLocation: updatedOrder.quote?.pickupAddress ? 
          `${updatedOrder.quote.pickupCity}, ${updatedOrder.quote.pickupState}` : 'TBD',
        deliveryLocation: updatedOrder.quote?.deliveryAddress ? 
          `${updatedOrder.quote.deliveryCity}, ${updatedOrder.quote.deliveryState}` : 'TBD',
        estimatedPickupDate: updatedOrder.estimatedPickupDate ? 
          new Date(updatedOrder.estimatedPickupDate).toLocaleDateString() : 'TBD',
        estimatedDeliveryDate: updatedOrder.estimatedDeliveryDate ? 
          new Date(updatedOrder.estimatedDeliveryDate).toLocaleDateString() : 'TBD'
      }
      
      if (status.toLowerCase() === 'delivered') {
        await createDeliveryNotification(
          updatedOrder.userId,
          updatedOrder.orderId,
          title,
          message,
          isImportant,
          { status: 'Delivered', skipDelivery: false }
        )
      } else {
        await createOrderUpdateNotification(
          updatedOrder.userId,
          updatedOrder.orderId,
          title,
          message,
          isImportant,
          { 
            status: status.charAt(0).toUpperCase() + status.slice(1),
            skipDelivery: false,
            ...orderDetails
          }
        )
      }
      
      console.log(`✅ Notification created for order ${updatedOrder.orderId} status: ${status}`)
    } catch (notifError) {
      console.error('Error creating order status notification:', notifError)
    }

    // Send dispatch notification to carrier if order is being confirmed (dispatched)
    if (status.toLowerCase() === 'confirmed' && updatedOrder.carrierName) {
      try {
        // Validate carrier email - use fallback if not provided or invalid
        const carrierEmail = (updatedOrder.carrierEmail && 
                             updatedOrder.carrierEmail !== 'Not available' && 
                             updatedOrder.carrierEmail !== 'N/A' && 
                             updatedOrder.carrierEmail.includes('@')) 
                             ? updatedOrder.carrierEmail 
                             : 'dispatch@centralfleet.com'
        
        if (!updatedOrder.carrierEmail || 
            updatedOrder.carrierEmail === 'Not available' || 
            updatedOrder.carrierEmail === 'N/A' || 
            !updatedOrder.carrierEmail.includes('@')) {
          console.warn(`⚠️ Invalid carrier email for ${updatedOrder.carrierName} (${updatedOrder.carrierEmail}), using fallback: ${carrierEmail}`)
        }
        
        console.log(`📧 Sending dispatch notification to carrier: ${updatedOrder.carrierName} (${carrierEmail})`)
        
        // Get order details for carrier notification
        const orderDetails = await prisma.order.findUnique({
          where: { id: orderId },
          include: {
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        })

        if (orderDetails && orderDetails.quote) {
          // Prepare vehicle details
          const vehicleDetails = orderDetails.quote.vehicles.map(vehicle => 
            `${vehicle.year} ${vehicle.make} ${vehicle.model}`
          ).join(', ')

          // Prepare contact information
          const pickupContact = `${orderDetails.quote.pickupContactName || 'TBD'} ${orderDetails.quote.pickupContactPhone ? `(${orderDetails.quote.pickupContactPhone})` : ''}`.trim()
          const deliveryContact = `${orderDetails.quote.deliveryContactName || 'TBD'} ${orderDetails.quote.deliveryContactPhone ? `(${orderDetails.quote.deliveryContactPhone})` : ''}`.trim()

          // Send dispatch notification to carrier using email queue service
          const { emailQueueService } = await import('../services/email-queue-service')
          const emailResult = await emailQueueService.queueEmail({
            recipientEmail: carrierEmail,
            templateType: 'carrier_dispatch',
            relatedEntityType: 'order',
            relatedEntityId: orderId.toString(),
            templateData: {
              carrierEmail: carrierEmail,
              carrierName: updatedOrder.carrierName,
              orderId: updatedOrder.orderId,
              vehicleDetails: vehicleDetails,
              pickupCity: orderDetails.quote.pickupCity || 'TBD',
              pickupState: orderDetails.quote.pickupState || 'TBD',
              deliveryCity: orderDetails.quote.deliveryCity || 'TBD',
              deliveryState: orderDetails.quote.deliveryState || 'TBD',
              pickupAddress: orderDetails.quote.pickupAddress || 'TBD',
              deliveryAddress: orderDetails.quote.deliveryAddress || 'TBD',
              pickupContact: pickupContact,
              deliveryContact: deliveryContact,
              carrierOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/orders/${orderId}`
            }
          })

          if (emailResult.success && !emailResult.skipped) {
            console.log(`✅ Dispatch notification sent to carrier ${updatedOrder.carrierName}:`, emailResult.messageId)
          } else if (emailResult.skipped) {
            console.log(`⚠️ Dispatch notification skipped due to deduplication for carrier ${updatedOrder.carrierName}`)
          } else {
            console.error(`❌ Failed to send dispatch notification to carrier ${updatedOrder.carrierName}:`, emailResult.error)
          }
        }
      } catch (carrierNotifError) {
        console.error('Error sending dispatch notification to carrier:', carrierNotifError)
      }
    }

    // Log the status change activity
    if (oldStatus !== status) {
      try {
        await logStatusChange(orderId, oldStatus, status, authorId, authorName)
        console.log(`✅ Status change logged for order ${updatedOrder.orderId}: ${oldStatus} → ${status}`)
        
        // If status is being set to confirmed (dispatched), log dispatch with instructions
        if (status.toLowerCase() === 'confirmed' && dispatchInstructions) {
          const { logDispatch } = await import('./order-notes')
          await logDispatch(orderId, updatedOrder.carrierName || 'Unknown Carrier', authorId, authorName, dispatchInstructions)
          console.log(`✅ Dispatch logged for order ${updatedOrder.orderId} with instructions`)
        }
      } catch (logError) {
        console.error('Error logging status change:', logError)
      }
    }
    
    const transformed = transformOrder(updatedOrder)
    
    // Add customer information
    transformed.customer = {
      id: updatedOrder.user.id,
      first_name: updatedOrder.user.firstName,
      last_name: updatedOrder.user.lastName,
      email: updatedOrder.user.email,
      company: updatedOrder.user.company
    }
    
    return transformed
  } catch (error) {
    console.error('Error updating order status:', error)
    return null
  }
}

export async function deleteOrder(orderId: number): Promise<boolean> {
  try {
    await prisma.order.delete({
      where: { id: orderId }
    })
    
    return true
  } catch (error) {
    console.error('Error deleting order:', error)
    return false
  }
}

export async function bulkUpdateOrderStatus(
  orderIds: number[],
  status: 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled'
): Promise<number> {
  if (orderIds.length === 0) return 0
  
  try {
    // Update orders individually to trigger notifications
    let updatedCount = 0
    
    for (const orderId of orderIds) {
      const updated = await updateOrderStatus(orderId, status)
      if (updated) updatedCount++
    }
    
    return updatedCount
  } catch (error) {
    console.error('Error bulk updating orders:', error)
    return 0
  }
}

export async function getOrdersByDateRange(
  startDate: string,
  endDate: string
): Promise<Order[]> {
  try {
    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      include: {
        user: true,
        quote: {
          include: {
            vehicles: true
          }
        },
        invoices: true // Include the invoices for this order
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    
    return orders.map(order => {
      const transformed = transformOrder(order)
      
      // Add customer information
      transformed.customer = {
        id: order.user.id,
        first_name: order.user.firstName,
        last_name: order.user.lastName,
        email: order.user.email,
        company: order.user.company
      }
      
      return transformed
    })
  } catch (error) {
    console.error('Error getting orders by date range:', error)
    return []
  }
}

// Helper function to transform Prisma order to legacy format
function transformOrder(order: any): Order {
  return {
    ...order,
    order_id: order.orderId,
    quote_id: order.quoteId,
    user_id: order.userId,
    status: order.status.toLowerCase(),
    carrier_name: order.carrierName,
    carrier_contact: order.carrierContact,
    carrier_phone: order.carrierPhone,
    carrier_email: order.carrierEmail,
    dispatch_instructions: order.dispatchInstructions,
    tracking_number: order.trackingNumber,
    estimated_pickup_date: order.estimatedPickupDate?.toISOString(),
    actual_pickup_date: order.actualPickupDate?.toISOString(),
    estimated_delivery_date: order.estimatedDeliveryDate?.toISOString(),
    actual_delivery_date: order.actualDeliveryDate?.toISOString(),
    created_at: order.createdAt.toISOString(),
    updated_at: order.updatedAt.toISOString(),
    // Include margin and pricing fields
    margin: order.margin,
    marginPercentage: order.marginPercentage,
    carrierCost: order.carrierCost,
    carrierCostPerVehicle: order.carrierCostPerVehicle,
    customerPrice: order.customerPrice,
    quote: order.quote ? {
      ...order.quote,
      vehicles: order.quote.vehicles?.map(transformQuoteVehicle)
    } : undefined,
    invoice: order.invoices && order.invoices.length > 0 ? {
      id: order.invoices[0].id,
      invoiceNumber: order.invoices[0].invoiceId,
      status: order.invoices[0].status
    } : undefined
  }
}

// Helper function to transform quote vehicle for consistency
function transformQuoteVehicle(vehicle: any) {
  return {
    ...vehicle,
    condition: vehicle.condition.toLowerCase(),
    transportType: vehicle.transportType.toLowerCase()
  }
}