import { prisma } from './prisma'
import { Prisma, Order as PrismaOrder } from '@prisma/client'
import { getOrganizationInfo, getOrganizationUserIds } from './organization'
import { buildEstimatedDateValuesFromTransit } from './utils/date-time'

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
    specialInstructions?: string
    validUntil?: string
    createdAt?: Date
    selectedCarrierQuoteId?: string
    carrierQuotes?: CarrierQuote[]
  }
  user?: {
    id: number
    firstName: string
    lastName: string
    email: string
    company: string
    phone?: string
  }
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  carrier?: {
    id: string
    name: string
    contactName: string
    contactPhone: string
    contactEmail: string
  }
  invoice?: {
    id: number
    invoiceNumber: string
    number: string
    status: string
    paymentStatus: "unpaid" | "paid" | "processing" | "overdue"
    invoiceStatus: "unsent" | "sent" | "completed" | "overdue"
    amountDue: number
    amountPaid?: number
    dueDate: string
    sentDate?: string
    paidDate?: string
    paymentMethod?: string
    paymentNotes?: string
  }
  confirmedAt?: Date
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

export interface CarrierQuote {
  id: string
  carrierQuoteId: string
  status: string
  carrierAmount: number
  customerAmount: number
  margin: number
  marginPercentage: number
  estimatedPickupDate?: Date
  estimatedDeliveryDate?: Date
  transitDays?: number
  transportType?: string
  paymentTerms?: string
  validUntil?: Date
  carrier: {
    id: string
    name: string
    dotNumber: string
    mcNumber: string
    rating: number
    onTimeRate: number
    contacts: Array<{
      id: string
      name: string
      title: string
      email: string
      phone: string
      type: string
      isPrimary: boolean
    }>
  }
  contactPerson?: {
    id: string
    name: string
    title: string
    email: string
    phone: string
  }
}

export interface CreateOrderData {
  quote_id: number
  user_id: number
  organization_id?: number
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
          
          // Calculate pricing per vehicle
          const totalPrice = quote.totalPrice ? Number(quote.totalPrice) : 0
          const pricePerVehicle = quote.pricePerVehicle ? Number(quote.pricePerVehicle) : 
            (totalPrice > 0 && quote.vehicles.length > 0 ? totalPrice / quote.vehicles.length : 0)
          
          // Find assigned carrier quote for this quote
          const assignedCarrierQuote = await tx.carrierQuote.findFirst({
            where: {
              quoteId: quote.id,
              assignedToQuote: true,
              assignmentPriority: 1
            }
          })
          
          const carrierCost = assignedCarrierQuote ? Number(assignedCarrierQuote.carrierAmount) : null
          const margin = (pricePerVehicle && carrierCost) ? pricePerVehicle - carrierCost : null
          const marginPercentage = (pricePerVehicle && carrierCost && pricePerVehicle > 0) ? 
            ((pricePerVehicle - carrierCost) / pricePerVehicle) * 100 : null

          const transitDaysString =
            assignedCarrierQuote?.transitDays ||
            quote.transitDays ||
            null
          const estimatedDates = buildEstimatedDateValuesFromTransit(transitDaysString, new Date())

          const createdOrder = await tx.order.create({
            data: {
              orderId,
              quoteId: quote.id,
              userId: userId,
              organizationId: quote.organizationId || null,
              vehicleId: vehicle.id,
              assignedVaUserId: quote.assignedVaUserId || null,
              
              // Preserve pricing from quote
              customerPrice: pricePerVehicle,
              pricePerVehicle: pricePerVehicle,
              
              // Carrier cost and relationship
              carrierCost: carrierCost,
              carrierId: assignedCarrierQuote?.carrierId,
              assignedCarrierQuoteId: assignedCarrierQuote?.id,
              carrierSelectionMethod: assignedCarrierQuote ? 'assigned' : 'pending',
              
              // Profitability
              margin: margin,
              marginPercentage: marginPercentage,

              // Estimated dates from order create date + transit (max, else min)
              ...(estimatedDates
                ? {
                    estimatedPickupDate: estimatedDates.estimatedPickupDate,
                    estimatedDeliveryDate: estimatedDates.estimatedDeliveryDate,
                  }
                : {}),
            }
          })
          await tx.orderNote.create({
            data: {
              orderId: createdOrder.id,
              content: `Order created from quote ${quote.quoteId} for ${vehicle.year} ${vehicle.make} ${vehicle.model}.`,
              type: 'ORDER_CREATION',
              authorName: 'System',
              activityType: 'order_creation',
              isInternal: true,
              newValue: createdOrder.orderId
            }
          })
          return createdOrder
        })
      )
      
      console.log(`DB: Successfully created ${orders.length} orders`)
      return orders
    })
    
    // Fetch the complete orders with relations
    const completeOrders = await Promise.all(
      result.map(order => getOrderById(order.id))
    )
    
    // Copy vehicle-specific documents to each order
    for (const order of completeOrders) {
      if (order && order.vehicle_id) {
        try {
          await copyVehicleDocumentsToOrder(order.id, order.vehicle_id, quoteId)
          console.log(`Vehicle-specific documents copied for order ${order.orderId}`)
        } catch (docError: any) {
          console.error(`Error copying documents for order ${order.orderId}:`, docError)
          // Don't fail the order creation if document copying fails
        }
      }
    }
    
    // Create main invoices and Zoho vendor POs for each order
    for (const order of completeOrders) {
      if (order) {
        try {
          const { createInvoiceForOrder } = await import('./invoices')
          await createInvoiceForOrder(order.id)
          console.log(`Invoice created for order ${order.orderId}`)
        } catch (invoiceError: any) {
          console.error(`Error creating invoice for order ${order.orderId}:`, invoiceError)
          // Don't fail the order creation if invoice creation fails
        }

      }
    }
    
    const orders = completeOrders.filter(order => order !== null) as Order[]

    if (orders.length > 0) {
      const { syncInquiryBridgeOnQuoteConvert } = await import(
        './services/inquiry-webhook-service'
      )
      syncInquiryBridgeOnQuoteConvert(quoteId)
    }

    return orders
  } catch (error: any) {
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
      
      const sourceQuote = data.organization_id
        ? null
        : await tx.quote.findUnique({
            where: { id: data.quote_id },
            select: { organizationId: true }
          })

      const order = await tx.order.create({
        data: {
          orderId,
          quoteId: data.quote_id,
          userId: data.user_id,
          organizationId: data.organization_id || sourceQuote?.organizationId || null,
          vehicleId: data.vehicle_id,
          carrierName: data.carrier_name,
          carrierContact: data.carrier_contact,
          carrierPhone: data.carrier_phone,
          carrierEmail: data.carrier_email,
          estimatedPickupDate: data.estimated_pickup_date ? new Date(data.estimated_pickup_date) : null,
          estimatedDeliveryDate: data.estimated_delivery_date ? new Date(data.estimated_delivery_date) : null
        }
      })
      await tx.orderNote.create({
        data: {
          orderId: order.id,
          content: `Order created (${order.orderId}).`,
          type: 'ORDER_CREATION',
          authorName: 'System',
          activityType: 'order_creation',
          isInternal: true,
          newValue: order.orderId
        }
      })
      
      console.log('DB: Order created successfully with ID:', order.id)
      return order
    })
    
    console.log('DB: Transaction completed successfully')
    
    // Fetch the complete order with relations
    const completeOrder = await getOrderById(result.id)
    
    // Create main invoice for the order and corresponding Zoho vendor PO
    if (completeOrder) {
      try {
        const { createInvoiceForOrder } = await import('./invoices')
        await createInvoiceForOrder(completeOrder.id)
        console.log(`Invoice created for order ${completeOrder.orderId}`)
      } catch (invoiceError: any) {
        console.error(`Error creating invoice for order ${completeOrder.orderId}:`, invoiceError)
        // Don't fail the order creation if invoice creation fails
      }

    }
    
    return completeOrder
  } catch (error: any) {
    console.error('Error creating order:', error)
    console.error('Error details:', error.message)
    if (error.stack) {
      console.error('Error stack:', error.stack)
    }
    return null
  }
}

/**
 * Get orders for organization (organization-scoped)
 * @param userId - Any user ID in the organization
 * @param status - Optional status filter
 * @param options - Pagination and search options
 */
export async function getOrdersByOrganization(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
    quote_id?: string
  }
): Promise<{ orders: Order[]; total: number }> {
  try {
    const organizationInfo = await getOrganizationInfo(userId)
    const organizationUserIds = await getOrganizationUserIds(userId)
    const activeMembershipCount = await (prisma as any).organizationMembership.count({
      where: { userId, portalStatus: 'ACTIVE' }
    })
    const useStrictOrganizationScope = activeMembershipCount > 1
    const activeOrganization = organizationInfo
      ? await (prisma as any).organization.findUnique({
          where: { id: organizationInfo.organizationId },
          select: { primaryUserId: true }
        })
      : null
    const legacyOwnerUserId = activeOrganization?.primaryUserId || null

    const whereClause: Prisma.OrderWhereInput = organizationInfo
      ? {
          deletedAt: null,
          ...(useStrictOrganizationScope
            ? {
                OR: [
                  { organizationId: organizationInfo.organizationId },
                  ...(legacyOwnerUserId
                    ? [{ AND: [{ organizationId: null }, { userId: legacyOwnerUserId }] }]
                    : []),
                ],
              }
            : {
                OR: [
                  { organizationId: organizationInfo.organizationId },
                  // Backward compatibility for legacy rows created before organizationId was populated.
                  { AND: [{ organizationId: null }, { userId: { in: organizationUserIds } }] },
                ],
              }),
        }
      : { userId: { in: organizationUserIds }, deletedAt: null }
    
    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }
    
    if (options?.quote_id) {
      whereClause.quote = {
        quoteId: options.quote_id
      }
    }
    
    // Add search functionality
    if (options?.search) {
      ;(whereClause as any).AND = [
        ...((whereClause as any).AND || []),
        {
          OR: [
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
    const order = await prisma.order.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: {
        quote: {
          include: {
            vehicles: true,
            assignedVaUser: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              }
            },
            carrierQuotes: {
              include: {
                carrier: {
                  include: {
                    contacts: true
                  }
                },
                contactPerson: true,
                reviewedByAdmin: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            }
          }
        },
        vehicle: true, // Include the specific vehicle for this order
        user: true,
        assignedVaUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        },
        invoices: {
          where: {
            deletedAt: null,
            status: { not: 'CANCELLED' }
          },
          orderBy: {
            createdAt: 'asc'
          }
        }, // Include active invoices for this order
        Carrier: {
          include: {
            contacts: true
          }
        }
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

    const vaUser = order.assignedVaUser || order.quote?.assignedVaUser
    ;(transformedOrder as any).assigned_va = vaUser
      ? `${vaUser.firstName || ''} ${vaUser.lastName || ''}`.trim()
      : 'Unassigned'
    ;(transformedOrder as any).assigned_va_user_id =
      order.assignedVaUserId || order.quote?.assignedVaUserId || null
    
    return transformedOrder
  } catch (error) {
    console.error('Error getting order by ID:', error)
    return null
  }
}

export async function getOrderByOrderId(orderId: string): Promise<Order | null> {
  try {
    const order = await prisma.order.findFirst({
      where: {
        orderId,
        deletedAt: null
      },
      include: {
        quote: {
          include: {
            vehicles: true,
            assignedVaUser: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              }
            },
            carrierQuotes: {
              include: {
                carrier: {
                  include: {
                    contacts: true
                  }
                },
                contactPerson: true,
                reviewedByAdmin: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            }
          }
        },
        vehicle: true, // Include the specific vehicle for this order
        user: true,
        assignedVaUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        },
        invoices: {
          where: {
            deletedAt: null,
            status: { not: 'CANCELLED' }
          },
          orderBy: {
            createdAt: 'asc'
          }
        }, // Include active invoices for this order
        Carrier: true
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

    const vaUser = order.assignedVaUser || order.quote?.assignedVaUser
    ;(transformedOrder as any).assigned_va = vaUser
      ? `${vaUser.firstName || ''} ${vaUser.lastName || ''}`.trim()
      : 'Unassigned'
    ;(transformedOrder as any).assigned_va_user_id =
      order.assignedVaUserId || order.quote?.assignedVaUserId || null
    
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
    
    // Note: Invoice generation is now handled manually by admin through the UI
    // No automatic invoice creation when order is delivered

    // Create notification for order status change.
    // Respect explicit customer email flag; do not auto-send if unchecked/undefined.
    if (data.status) {
      try {
        const orderForNotification = await getOrderById(id)
        if (orderForNotification) {
          const { createOrderUpdateNotification, createDeliveryNotification } = await import('./notifications')
          const shouldNotifyCustomer = (orderForNotification as any).emailCustomerOnStatusChange === true
          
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
          
          if (!shouldNotifyCustomer) {
            console.log(`ℹ️ Skipping customer order status notification for ${orderForNotification.orderId} (email flag disabled)`)
          } else if (data.status.toLowerCase() === 'delivered') {
            await createDeliveryNotification(
              orderForNotification.userId,
              orderForNotification.orderId,
              title,
              message,
              isImportant,
              { skipDelivery: true }
            )
          } else {
            await createOrderUpdateNotification(
              orderForNotification.userId,
              orderForNotification.orderId,
              title,
              message,
              isImportant,
              { skipDelivery: true }
            )
          }
          
          console.log(`✅ Notification created for order ${orderForNotification.orderId} status: ${data.status}`)
        }
      } catch (notifError) {
        console.error('Error creating order status notification:', notifError)
      }
    }
    
    const { syncOrderBridgeOnOrderUpdate } = await import(
      './services/order-webhook-service'
    )
    if (data.status) {
      syncOrderBridgeOnOrderUpdate(id)
    }

    return await getOrderById(id)
  } catch (error) {
    console.error('Error updating order:', error)
    return null
  }
}

export interface UpdateVehicleData {
  year?: number | string
  make?: string
  model?: string
  type?: string
  vin?: string
  condition?: string
  transportType?: string
}

export async function updateOrderVehicle(
  id: number,
  vehicleData: UpdateVehicleData
): Promise<Order | null> {
  try {
    // Get the order to find the vehicle ID
    const order = await prisma.order.findUnique({
      where: { id },
      include: { vehicle: true }
    })
    
    if (!order) {
      throw new Error('Order not found')
    }
    
    if (!order.vehicleId) {
      throw new Error('Order has no associated vehicle')
    }
    
    // Get current vehicle data for comparison
    const currentVehicle = order.vehicle
    if (!currentVehicle) {
      throw new Error('Current vehicle data not found')
    }
    
    // Prepare update data for vehicle
    const updateData: Prisma.QuoteVehicleUpdateInput = {}
    const changes = []
    
    if (vehicleData.year !== undefined) {
      const yearInt = parseInt(vehicleData.year.toString())
      if (!isNaN(yearInt) && yearInt !== currentVehicle.year) {
        updateData.year = yearInt
        changes.push(`Year: ${currentVehicle.year} → ${yearInt}`)
      }
    }
    
    if (vehicleData.make !== undefined && vehicleData.make !== currentVehicle.make) {
      updateData.make = vehicleData.make
      changes.push(`Make: ${currentVehicle.make} → ${vehicleData.make}`)
    }
    
    if (vehicleData.model !== undefined && vehicleData.model !== currentVehicle.model) {
      updateData.model = vehicleData.model
      changes.push(`Model: ${currentVehicle.model} → ${vehicleData.model}`)
    }
    
    if (vehicleData.type !== undefined && vehicleData.type !== (currentVehicle as any).type) {
      updateData.type = vehicleData.type
      changes.push(`Vehicle Type: ${(currentVehicle as any).type || 'N/A'} → ${vehicleData.type}`)
    }
    
    if (vehicleData.vin !== undefined && vehicleData.vin !== currentVehicle.vin) {
      updateData.vin = vehicleData.vin
      changes.push(`VIN: ${currentVehicle.vin || 'N/A'} → ${vehicleData.vin}`)
    }
    
    if (vehicleData.condition !== undefined && vehicleData.condition.toUpperCase() !== currentVehicle.condition.toUpperCase()) {
      updateData.condition = vehicleData.condition.toUpperCase() as any
      changes.push(`Condition: ${currentVehicle.condition.toLowerCase()} → ${vehicleData.condition.toLowerCase()}`)
    }
    
    if (vehicleData.transportType !== undefined && vehicleData.transportType.toUpperCase() !== currentVehicle.transportType.toUpperCase()) {
      updateData.transportType = vehicleData.transportType.toUpperCase() as any
      changes.push(`Transport Type: ${currentVehicle.transportType.toLowerCase()} → ${vehicleData.transportType.toLowerCase()}`)
    }
    
    // Only update if there are changes
    if (Object.keys(updateData).length > 0) {
      // Update the vehicle
      await prisma.quoteVehicle.update({
        where: { id: order.vehicleId },
        data: updateData
      })
      
      // Create automatic internal note for vehicle updates
      if (changes.length > 0) {
        const noteContent = `Vehicle information updated:\n${changes.join('\n')}`
        
        await prisma.orderNote.create({
          data: {
            orderId: id,
            content: noteContent,
            type: 'SYSTEM_UPDATE',
            authorId: null,
            authorName: 'System',
            isInternal: true
          }
        })
      }
    }
    
    // Return the updated order with fresh vehicle data
    return await getOrderById(id)
  } catch (error) {
    console.error('Error updating vehicle:', error)
    return null
  }
}

export interface UpdateRouteData {
  pickupAddress?: string
  pickupCity?: string
  pickupState?: string
  pickupZip?: string
  pickupContactName?: string
  pickupContactPhone?: string
  deliveryAddress?: string
  deliveryCity?: string
  deliveryState?: string
  deliveryZip?: string
  deliveryContactName?: string
  deliveryContactPhone?: string
}

export async function updateOrderRoute(
  id: number,
  routeData: UpdateRouteData
): Promise<Order | null> {
  try {
    // Get the order to find the quote ID
    const order = await prisma.order.findUnique({
      where: { id },
      include: { quote: true }
    })
    
    if (!order) {
      throw new Error('Order not found')
    }
    
    if (!order.quoteId) {
      throw new Error('Order has no associated quote')
    }
    
    // Get current quote data for comparison
    const currentQuote = order.quote
    if (!currentQuote) {
      throw new Error('Current quote data not found')
    }
    
    // Prepare update data for quote
    const updateData: Prisma.QuoteUpdateInput = {}
    const changes = []
    
    if (routeData.pickupAddress !== undefined && routeData.pickupAddress !== currentQuote.pickupAddress) {
      updateData.pickupAddress = routeData.pickupAddress
      changes.push(`Pickup Address: ${currentQuote.pickupAddress || 'N/A'} → ${routeData.pickupAddress}`)
    }
    
    if (routeData.pickupCity !== undefined && routeData.pickupCity !== currentQuote.pickupCity) {
      updateData.pickupCity = routeData.pickupCity
      changes.push(`Pickup City: ${currentQuote.pickupCity || 'N/A'} → ${routeData.pickupCity}`)
    }
    
    if (routeData.pickupState !== undefined && routeData.pickupState !== currentQuote.pickupState) {
      updateData.pickupState = routeData.pickupState
      changes.push(`Pickup State: ${currentQuote.pickupState || 'N/A'} → ${routeData.pickupState}`)
    }
    
    if (routeData.pickupZip !== undefined && routeData.pickupZip !== currentQuote.pickupZip) {
      updateData.pickupZip = routeData.pickupZip
      changes.push(`Pickup Zip: ${currentQuote.pickupZip || 'N/A'} → ${routeData.pickupZip}`)
    }
    
    if (routeData.pickupContactName !== undefined && routeData.pickupContactName !== currentQuote.pickupContactName) {
      updateData.pickupContactName = routeData.pickupContactName
      changes.push(`Pickup Contact: ${currentQuote.pickupContactName || 'N/A'} → ${routeData.pickupContactName}`)
    }
    
    if (routeData.pickupContactPhone !== undefined && routeData.pickupContactPhone !== currentQuote.pickupContactPhone) {
      updateData.pickupContactPhone = routeData.pickupContactPhone
      changes.push(`Pickup Phone: ${currentQuote.pickupContactPhone || 'N/A'} → ${routeData.pickupContactPhone}`)
    }
    
    if (routeData.deliveryAddress !== undefined && routeData.deliveryAddress !== currentQuote.deliveryAddress) {
      updateData.deliveryAddress = routeData.deliveryAddress
      changes.push(`Delivery Address: ${currentQuote.deliveryAddress || 'N/A'} → ${routeData.deliveryAddress}`)
    }
    
    if (routeData.deliveryCity !== undefined && routeData.deliveryCity !== currentQuote.deliveryCity) {
      updateData.deliveryCity = routeData.deliveryCity
      changes.push(`Delivery City: ${currentQuote.deliveryCity || 'N/A'} → ${routeData.deliveryCity}`)
    }
    
    if (routeData.deliveryState !== undefined && routeData.deliveryState !== currentQuote.deliveryState) {
      updateData.deliveryState = routeData.deliveryState
      changes.push(`Delivery State: ${currentQuote.deliveryState || 'N/A'} → ${routeData.deliveryState}`)
    }
    
    if (routeData.deliveryZip !== undefined && routeData.deliveryZip !== currentQuote.deliveryZip) {
      updateData.deliveryZip = routeData.deliveryZip
      changes.push(`Delivery Zip: ${currentQuote.deliveryZip || 'N/A'} → ${routeData.deliveryZip}`)
    }
    
    if (routeData.deliveryContactName !== undefined && routeData.deliveryContactName !== currentQuote.deliveryContactName) {
      updateData.deliveryContactName = routeData.deliveryContactName
      changes.push(`Delivery Contact: ${currentQuote.deliveryContactName || 'N/A'} → ${routeData.deliveryContactName}`)
    }
    
    if (routeData.deliveryContactPhone !== undefined && routeData.deliveryContactPhone !== currentQuote.deliveryContactPhone) {
      updateData.deliveryContactPhone = routeData.deliveryContactPhone
      changes.push(`Delivery Phone: ${currentQuote.deliveryContactPhone || 'N/A'} → ${routeData.deliveryContactPhone}`)
    }
    
    // Only update if there are changes
    if (Object.keys(updateData).length > 0) {
      // Update the quote
      await prisma.quote.update({
        where: { id: order.quoteId },
        data: updateData
      })
      
      // Create automatic internal note for route updates
      if (changes.length > 0) {
        const noteContent = `Route information updated:\n${changes.join('\n')}`
        
        await prisma.orderNote.create({
          data: {
            orderId: id,
            content: noteContent,
            type: 'SYSTEM_UPDATE',
            authorId: null,
            authorName: 'System',
            isInternal: true
          }
        })
      }
    }
    
    // Return the updated order with fresh route data
    return await getOrderById(id)
  } catch (error) {
    console.error('Error updating route:', error)
    return null
  }
}

/**
 * Get order summary for organization (organization-scoped)
 */
export async function getOrderSummaryByOrganization(userId: number, filters?: {
  quote_id?: string
  status?: string
  search?: string
}) {
  try {
    const organizationInfo = await getOrganizationInfo(userId)
    const organizationUserIds = await getOrganizationUserIds(userId)
    const activeMembershipCount = await (prisma as any).organizationMembership.count({
      where: { userId, portalStatus: 'ACTIVE' }
    })
    const useStrictOrganizationScope = activeMembershipCount > 1
    const activeOrganization = organizationInfo
      ? await (prisma as any).organization.findUnique({
          where: { id: organizationInfo.organizationId },
          select: { primaryUserId: true }
        })
      : null
    const legacyOwnerUserId = activeOrganization?.primaryUserId || null
    
    // Build where clause for filtering
    const whereClause: Prisma.OrderWhereInput = organizationInfo
      ? {
          deletedAt: null,
          ...(useStrictOrganizationScope
            ? {
                OR: [
                  { organizationId: organizationInfo.organizationId },
                  ...(legacyOwnerUserId
                    ? [{ AND: [{ organizationId: null }, { userId: legacyOwnerUserId }] }]
                    : []),
                ],
              }
            : {
                OR: [
                  { organizationId: organizationInfo.organizationId },
                  // Backward compatibility for legacy rows created before organizationId was populated.
                  { AND: [{ organizationId: null }, { userId: { in: organizationUserIds } }] },
                ],
              }),
        }
      : { userId: { in: organizationUserIds }, deletedAt: null }
    
    if (filters?.quote_id) {
      whereClause.quote = {
        quoteId: filters.quote_id
      }
    }
    
    if (filters?.status && filters.status !== 'all') {
      whereClause.status = filters.status.toUpperCase() as any
    }
    
    // Add search functionality
    if (filters?.search) {
      ;(whereClause as any).AND = [
        ...((whereClause as any).AND || []),
        {
          OR: [
            { orderId: { contains: filters.search, mode: 'insensitive' } },
            { trackingNumber: { contains: filters.search, mode: 'insensitive' } },
            { carrierName: { contains: filters.search, mode: 'insensitive' } },
            { quote: { vehicles: { some: { vin: { contains: filters.search, mode: 'insensitive' } } } } },
            { quote: { vehicles: { some: { make: { contains: filters.search, mode: 'insensitive' } } } } },
            { quote: { vehicles: { some: { model: { contains: filters.search, mode: 'insensitive' } } } } },
            { vehicle: { vin: { contains: filters.search, mode: 'insensitive' } } },
            { vehicle: { make: { contains: filters.search, mode: 'insensitive' } } },
            { vehicle: { model: { contains: filters.search, mode: 'insensitive' } } }
          ]
        }
      ]
    }

    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfTomorrow = new Date(startOfToday)
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1)
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = startOfThisMonth

    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      inTransitOrders,
      deliveredOrders,
      ordersThisMonth,
      deliveredThisMonth,
      deliveredLastMonth,
      deliveredToday,
      deliveredForOnTime
    ] = await Promise.all([
      prisma.order.count({ where: whereClause }),
      prisma.order.count({ where: { ...whereClause, status: 'PENDING' } }),
      prisma.order.count({ where: { ...whereClause, status: 'CONFIRMED' } }),
      prisma.order.count({ where: { ...whereClause, status: 'IN_TRANSIT' } }),
      prisma.order.count({ where: { ...whereClause, status: 'DELIVERED' } }),
      prisma.order.count({
        where: {
          ...whereClause,
          createdAt: {
            gte: startOfThisMonth
          }
        }
      }),
      prisma.order.count({
        where: {
          AND: [
            whereClause,
            { status: 'DELIVERED' },
            {
              OR: [
                { actualDeliveryDate: { gte: startOfThisMonth } },
                {
                  AND: [
                    { actualDeliveryDate: null },
                    { updatedAt: { gte: startOfThisMonth } }
                  ]
                }
              ]
            }
          ]
        }
      }),
      prisma.order.count({
        where: {
          AND: [
            whereClause,
            { status: 'DELIVERED' },
            {
              OR: [
                {
                  actualDeliveryDate: {
                    gte: startOfLastMonth,
                    lt: endOfLastMonth
                  }
                },
                {
                  AND: [
                    { actualDeliveryDate: null },
                    {
                      updatedAt: {
                        gte: startOfLastMonth,
                        lt: endOfLastMonth
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      }),
      prisma.order.count({
        where: {
          AND: [
            whereClause,
            { status: 'DELIVERED' },
            {
              OR: [
                {
                  actualDeliveryDate: {
                    gte: startOfToday,
                    lt: startOfTomorrow
                  }
                },
                {
                  AND: [
                    { actualDeliveryDate: null },
                    {
                      updatedAt: {
                        gte: startOfToday,
                        lt: startOfTomorrow
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      }),
      prisma.order.findMany({
        where: {
          AND: [
            whereClause,
            { status: 'DELIVERED' },
            { actualDeliveryDate: { not: null } },
            { estimatedDeliveryDate: { not: null } }
          ]
        },
        select: {
          actualDeliveryDate: true,
          estimatedDeliveryDate: true
        }
      })
    ])

    const growthPercentage = deliveredLastMonth > 0
      ? Math.round(((deliveredThisMonth - deliveredLastMonth) / deliveredLastMonth) * 100)
      : deliveredThisMonth > 0
        ? 100
        : null

    const onTimeDeliveries = deliveredForOnTime.filter((order) => {
      if (!order.actualDeliveryDate || !order.estimatedDeliveryDate) return false
      return order.actualDeliveryDate <= order.estimatedDeliveryDate
    }).length
    const onTimeRate = deliveredForOnTime.length > 0
      ? Math.round((onTimeDeliveries / deliveredForOnTime.length) * 100)
      : null

    const activeOrders = pendingOrders + confirmedOrders + inTransitOrders
    
    return {
      total_orders: totalOrders,
      pending_orders: pendingOrders,
      confirmed_orders: confirmedOrders,
      in_transit_orders: inTransitOrders,
      active_orders: activeOrders,
      delivered_orders: deliveredOrders,
      delivered_today: deliveredToday,
      delivered_this_month: deliveredThisMonth,
      growth_percentage: growthPercentage,
      on_time_rate: onTimeRate,
      orders_this_month: ordersThisMonth
    }
  } catch (error) {
    console.error('Error getting order summary:', error)
    return {
      total_orders: 0,
      pending_orders: 0,
      confirmed_orders: 0,
      in_transit_orders: 0,
      active_orders: 0,
      delivered_orders: 0,
      delivered_today: 0,
      delivered_this_month: 0,
      growth_percentage: null,
      on_time_rate: null,
      orders_this_month: 0
    }
  }
}

// Helper function to transform Prisma order to legacy format
function 
transformOrder(order: any): Order {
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
      quoteId: order.quote.quoteId, // Ensure quoteId is included
      vehicles: order.quote.vehicles?.map(transformQuoteVehicle)
    } : undefined,
    carrier: order.Carrier ? {
      id: order.Carrier.id,
      name: order.Carrier.name,
      contactName: order.Carrier.contacts?.find((c: any) => c.isPrimary)?.name || order.Carrier.contacts?.[0]?.name || order.Carrier.contactName || '-',
      contactPhone: order.Carrier.contacts?.find((c: any) => c.isPrimary)?.phone || order.Carrier.contacts?.[0]?.phone || order.Carrier.contactPhone || '-',
      contactEmail: order.Carrier.contacts?.find((c: any) => c.isPrimary)?.email || order.Carrier.contacts?.[0]?.email || order.Carrier.contactEmail || '-'
    } : undefined,
    invoice: order.invoices && order.invoices.length > 0 ? {
      id: order.invoices[order.invoices.length - 1].id,
      invoiceNumber: order.invoices[order.invoices.length - 1].invoiceId,
      number: order.invoices[order.invoices.length - 1].invoiceId,
      status: order.invoices[order.invoices.length - 1].status.toLowerCase(),
      paymentStatus: order.invoices[order.invoices.length - 1].status.toLowerCase(),
      invoiceStatus: order.invoices[order.invoices.length - 1].status.toLowerCase(),
      amountDue: parseFloat(order.invoices[order.invoices.length - 1].totalAmount.toString()) || 0,
      amountPaid: order.invoices[order.invoices.length - 1].paidDate ? parseFloat(order.invoices[order.invoices.length - 1].totalAmount.toString()) || 0 : undefined,
      dueDate: order.invoices[order.invoices.length - 1].dueDate ? order.invoices[order.invoices.length - 1].dueDate.toISOString().split('T')[0] : '',
      sentDate: order.invoices[order.invoices.length - 1].issueDate ? order.invoices[order.invoices.length - 1].issueDate.toISOString().split('T')[0] : undefined,
      paidDate: order.invoices[order.invoices.length - 1].paidDate ? order.invoices[order.invoices.length - 1].paidDate.toISOString().split('T')[0] : undefined,
      paymentMethod: order.invoices[order.invoices.length - 1].paymentMethod || undefined,
      paymentNotes: order.invoices[order.invoices.length - 1].notes || undefined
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

// Enhanced order details for new design
export interface EnhancedOrderDetails {
  id: string
  status: string
  statusLabel: string
  orderDate: string
  estimatedDelivery: string
  vehicle: {
    year: string
    make: string
    model: string
    vin: string
    condition: string
    transportType: string
  }
  route: {
    pickup: {
      address: string
      date: string
      contact: string
      phone: string
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  quote: {
    amount: number
    validUntil: string
    instructions: string
  }
  carrier: {
    name: string
    transportType: string
    insurance: string
  }
  timeline: Array<{
    step: string
    completed: boolean
    date: string | null
    time: string | null
    current?: boolean
  }>
  updates: Array<{
    message: string
    date: string
    time: string
    type: string
  }>
  invoice?: {
    id: string
    number: string
    paymentStatus: string
  }
  paymentStatus: string
  trackingNumber?: string
}

export async function getOrderWithEnhancedDetails(
  identifier: string | number,
  type: 'id' | 'orderId'
): Promise<EnhancedOrderDetails | null> {
  try {
    const whereClause = type === 'id' 
      ? { id: identifier as number, deletedAt: null as null }
      : { orderId: identifier as string, deletedAt: null as null }
    
    const order = await prisma.order.findFirst({
      where: whereClause,
      include: {
        quote: {
          include: {
            vehicles: true
          }
        },
        vehicle: true,
        user: true,
        invoices: {
          where: {
            deletedAt: null,
            status: { not: 'CANCELLED' }
          },
          orderBy: {
            createdAt: 'asc'
          }
        },
        Carrier: true
      }
    })
    
    if (!order) return null
    
    // Get the vehicle for this order (either specific vehicle or first from quote)
    const vehicle = order.vehicle || order.quote?.vehicles?.[0]
    if (!vehicle) return null
    
    // Format dates
    const formatDate = (date: Date | null): string => {
      if (!date) return ''
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(date)
    }
    
    const formatDateTime = (date: Date | null): { date: string; time: string } => {
      if (!date) return { date: '', time: '' }
      return {
        date: formatDate(date),
        time: new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        }).format(date)
      }
    }
    
    // Status mapping
    const statusMap: Record<string, string> = {
      'pending': 'Quote Requested',
      'confirmed': 'Quote Accepted',
      'in_transit': 'In Transit',
      'delivered': 'Delivered',
      'cancelled': 'Cancelled'
    }
    
    // Generate timeline
    const timeline = [
      {
        step: 'Quote Requested',
        completed: true,
        date: formatDate(order.createdAt),
        time: formatDateTime(order.createdAt).time
      },
      {
        step: 'Quote Sent',
        completed: ['confirmed', 'in_transit', 'delivered'].includes(order.status.toLowerCase()),
        date: order.quote?.createdAt ? formatDate(order.quote.createdAt) : null,
        time: order.quote?.createdAt ? formatDateTime(order.quote.createdAt).time : null
      },
      {
        step: 'Quote Accepted',
        completed: ['confirmed', 'in_transit', 'delivered'].includes(order.status.toLowerCase()),
        date: order.confirmedAt ? formatDate(order.confirmedAt) : null,
        time: order.confirmedAt ? formatDateTime(order.confirmedAt).time : null
      },
      {
        step: 'In Transit',
        completed: ['in_transit', 'delivered'].includes(order.status.toLowerCase()),
        date: order.actualPickupDate ? formatDate(order.actualPickupDate) : null,
        time: order.actualPickupDate ? formatDateTime(order.actualPickupDate).time : null,
        current: order.status.toLowerCase() === 'in_transit'
      },
      {
        step: 'Delivered',
        completed: order.status.toLowerCase() === 'delivered',
        date: order.actualDeliveryDate ? formatDate(order.actualDeliveryDate) : null,
        time: order.actualDeliveryDate ? formatDateTime(order.actualDeliveryDate).time : null
      }
    ]
    
    // Generate status updates
    const updates = [
      {
        message: 'Order created',
        date: formatDate(order.createdAt),
        time: formatDateTime(order.createdAt).time,
        type: 'created'
      }
    ]
    
    if (order.quote?.createdAt) {
      updates.unshift({
        message: 'Quote sent to customer',
        date: formatDate(order.quote.createdAt),
        time: formatDateTime(order.quote.createdAt).time,
        type: 'quote'
      })
    }
    
    if (order.confirmedAt) {
      updates.unshift({
        message: 'Quote approved by customer',
        date: formatDate(order.confirmedAt),
        time: formatDateTime(order.confirmedAt).time,
        type: 'approval'
      })
    }
    
    if (order.carrierName) {
      updates.unshift({
        message: 'Carrier assigned',
        date: formatDate(order.updatedAt),
        time: formatDateTime(order.updatedAt).time,
        type: 'info'
      })
    }
    
    if (order.actualPickupDate) {
      updates.unshift({
        message: `Vehicle picked up in ${order.quote?.pickupCity || 'pickup location'}`,
        date: formatDate(order.actualPickupDate),
        time: formatDateTime(order.actualPickupDate).time,
        type: 'pickup'
      })
    }
    
    if (order.actualDeliveryDate) {
      updates.unshift({
        message: `Vehicle delivered in ${order.quote?.deliveryCity || 'delivery location'}`,
        date: formatDate(order.actualDeliveryDate),
        time: formatDateTime(order.actualDeliveryDate).time,
        type: 'delivery'
      })
    }
    
    return {
      id: order.orderId,
      status: order.status.toLowerCase(),
      statusLabel: statusMap[order.status.toLowerCase()] || order.status,
      orderDate: formatDate(order.createdAt),
      estimatedDelivery: formatDate(order.estimatedDeliveryDate),
      vehicle: {
        year: vehicle.year.toString(),
        make: vehicle.make,
        model: vehicle.model,
        vin: vehicle.vin || '',
        condition: vehicle.condition.toLowerCase(),
        transportType: vehicle.transportType.toLowerCase()
      },
      route: {
        pickup: {
          address: `${order.quote?.pickupAddress || ''}, ${order.quote?.pickupCity || ''}, ${order.quote?.pickupState || ''} ${order.quote?.pickupZip || ''}`.trim(),
          date: formatDate(order.estimatedPickupDate || order.actualPickupDate),
          contact: order.user?.firstName && order.user?.lastName ? `${order.user.firstName} ${order.user.lastName}` : 'Contact name',
          phone: order.user?.phone || '(000) 000-0000'
        },
        delivery: {
          address: `${order.quote?.deliveryAddress || ''}, ${order.quote?.deliveryCity || ''}, ${order.quote?.deliveryState || ''} ${order.quote?.deliveryZip || ''}`.trim(),
          date: formatDate(order.estimatedDeliveryDate || order.actualDeliveryDate) + (order.estimatedDeliveryDate && !order.actualDeliveryDate ? ' (Estimated)' : ''),
          contact: order.user?.firstName && order.user?.lastName ? `${order.user.firstName} ${order.user.lastName}` : 'Contact name',
          phone: order.user?.phone || '(000) 000-0000'
        }
      },
      quote: {
        amount: order.quote?.totalPrice || 0,
        validUntil: order.quote?.validUntil ? formatDate(new Date(order.quote.validUntil)) : '',
        instructions: order.quote?.specialInstructions || 'No special instructions'
      },
      carrier: {
        name: order.carrierName || 'Professional Carrier (TBD)',
        transportType: vehicle.transportType.toLowerCase(),
        insurance: 'Fully Insured - $100,000'
      },
      timeline,
      updates,
      invoice: order.invoice ? {
        id: order.invoice.id.toString(),
        number: order.invoice.invoiceNumber || '',
        paymentStatus: order.invoice.status?.toLowerCase() || 'unpaid'
      } : undefined,
      paymentStatus: order.invoice?.status?.toLowerCase() || 'unpaid',
      trackingNumber: order.trackingNumber || undefined
    }
  } catch (error) {
    console.error('Error getting enhanced order details:', error)
    return null
  }
}

// Backward compatibility functions
export const getOrdersByUserId = getOrdersByOrganization;
export const getOrderSummary = getOrderSummaryByOrganization;

/**
 * Copy vehicle-specific documents from quote to order
 */
async function copyVehicleDocumentsToOrder(orderId: number, vehicleId: number, quoteId: number): Promise<void> {
  try {
    // Get all quote documents for this specific vehicle
    const quoteDocuments = await prisma.quote_documents.findMany({
      where: {
        quote_id: quoteId,
        vehicle_id: vehicleId
      }
    })

    console.log(`Found ${quoteDocuments.length} vehicle-specific documents for vehicle ${vehicleId}`)

    // Copy each document to the order
    for (const doc of quoteDocuments) {
      const { v4: uuidv4 } = await import('uuid')
      await prisma.order_documents.create({
        data: {
          id: uuidv4(), // Generate new UUID for order document
          order_id: orderId,
          name: doc.name,
          type: doc.type,
          url: doc.url,
          uploaded_at: doc.uploaded_at,
          expiry_date: doc.expiry_date,
          status: doc.status,
          verified_by: doc.verified_by,
          verified_at: doc.verified_at,
          file_size: doc.file_size,
          mime_type: doc.mime_type,
          description: doc.description,
          uploaded_by: doc.uploaded_by
        }
      })
    }

    console.log(`Successfully copied ${quoteDocuments.length} documents to order ${orderId}`)
  } catch (error) {
    console.error('Error copying vehicle documents to order:', error)
    throw error
  }
}
