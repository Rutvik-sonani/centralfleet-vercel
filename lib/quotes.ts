import { getInvoiceById } from './invoices'
import { prisma } from './prisma'
import { Prisma, Quote as PrismaQuote, QuoteVehicle as PrismaQuoteVehicle, QuoteAttachment as PrismaQuoteAttachment } from '@prisma/client'
import { getOrganizationUserIds } from './organization'

export interface Quote extends PrismaQuote {
  vehicles?: QuoteVehicle[]
  attachments?: QuoteAttachment[]
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  user?: {
    id: number
    firstName: string
    lastName: string
    email: string
    company: string
  }
}

export interface QuoteVehicle extends PrismaQuoteVehicle {}

export interface QuoteAttachment extends PrismaQuoteAttachment {}

export interface CreateQuoteData {
  user_id: number
  pickup_address: string
  pickup_city: string
  pickup_state: string
  pickup_zip: string
  pickup_date?: string
  pickup_contact_name?: string
  pickup_contact_phone?: string
  pickup_contact_email?: string
  pickup_instructions?: string
  
  delivery_address: string
  delivery_city: string
  delivery_state: string
  delivery_zip: string
  delivery_date?: string
  delivery_contact_name?: string
  delivery_contact_phone?: string
  delivery_contact_email?: string
  delivery_instructions?: string
  
  special_instructions?: string
  
  vehicles: {
    vin?: string
    year: number
    make: string
    model: string
    condition: 'running' | 'non-running'
    transport_type: 'open' | 'enclosed'
  }[]
}

// Helper function to generate unique quote ID
async function generateQuoteId(): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  
  // Find the highest quote number for today
  const lastQuote = await prisma.quote.findFirst({
    where: {
      quoteId: {
        startsWith: `QTE-${today}-`
      }
    },
    orderBy: {
      quoteId: 'desc'
    }
  })
  
  let counter = 1
  if (lastQuote) {
    const lastNumber = parseInt(lastQuote.quoteId.slice(-4))
    counter = lastNumber + 1
  }
  
  return `QTE-${today}-${counter.toString().padStart(4, '0')}`
}

export async function createQuote(data: CreateQuoteData): Promise<Quote | null> {
  try {
    console.log('DB: Starting quote creation transaction')
    
    const result = await prisma.$transaction(async (tx) => {
      // Generate unique quote ID
      console.log('DB: Generating quote ID')
      const quoteId = await generateQuoteId()
      console.log('DB: Generated quote ID:', quoteId)
      
      // Create quote
      console.log('DB: Creating quote with data:', {
        quoteId,
        userId: data.user_id,
        pickupCity: data.pickup_city,
        pickupState: data.pickup_state,
        deliveryCity: data.delivery_city,
        deliveryState: data.delivery_state
      })
      
      const quote = await tx.quote.create({
        data: {
          quoteId,
          userId: data.user_id,
          pickupAddress: data.pickup_address,
          pickupCity: data.pickup_city,
          pickupState: data.pickup_state,
          pickupZip: data.pickup_zip,
          pickupDate: data.pickup_date ? new Date(data.pickup_date) : null,
          pickupContactName: data.pickup_contact_name,
          pickupContactPhone: data.pickup_contact_phone,
          pickupContactEmail: data.pickup_contact_email,
          pickupInstructions: data.pickup_instructions,
          deliveryAddress: data.delivery_address,
          deliveryCity: data.delivery_city,
          deliveryState: data.delivery_state,
          deliveryZip: data.delivery_zip,
          deliveryDate: data.delivery_date ? new Date(data.delivery_date) : null,
          deliveryContactName: data.delivery_contact_name,
          deliveryContactPhone: data.delivery_contact_phone,
          deliveryContactEmail: data.delivery_contact_email,
          deliveryInstructions: data.delivery_instructions,
          specialInstructions: data.special_instructions
        }
      })
      
      console.log('DB: Quote created successfully with ID:', quote.id)
      
      // Create vehicles
      console.log('DB: Creating', data.vehicles.length, 'vehicles')
      const vehicles = await Promise.all(
        data.vehicles.map(vehicle => {
          console.log('DB: Creating vehicle:', {
            quoteId: quote.id,
            year: vehicle.year,
            make: vehicle.make,
            model: vehicle.model,
            condition: vehicle.condition,
            transportType: vehicle.transport_type
          })
          
          return tx.quoteVehicle.create({
            data: {
              quoteId: quote.id,
              vin: vehicle.vin,
              year: vehicle.year,
              make: vehicle.make,
              model: vehicle.model,
              condition: vehicle.condition === 'running' ? 'RUNNING' : 'NON_RUNNING',
              transportType: vehicle.transport_type === 'open' ? 'OPEN' : 'ENCLOSED'
            }
          })
        })
      )
      
      console.log('DB: All vehicles created successfully')
      
      return { quote, vehicles }
    })
    
    console.log('DB: Transaction completed successfully')
    
    // Fetch the complete quote with vehicles
    const completeQuote = await getQuoteById(result.quote.id)
    return completeQuote
  } catch (error) {
    console.error('Error creating quote:', error)
    console.error('Error details:', error.message)
    if (error.stack) {
      console.error('Error stack:', error.stack)
    }
    return null
  }
}

/**
 * Get quotes for organization (organization-scoped)
 * @param userId - Any user ID in the organization
 * @param status - Optional status filter
 * @param options - Pagination and search options
 */
export async function getQuotesByOrganization(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
  }
): Promise<{ quotes: Quote[]; total: number }> {
  try {
    const organizationUserIds = await getOrganizationUserIds(userId)
    
    const whereClause: Prisma.QuoteWhereInput = {
      userId: { in: organizationUserIds }
    }
    
    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }
    
    // Add search functionality
    if (options?.search) {
      whereClause.OR = [
        { quoteId: { contains: options.search, mode: 'insensitive' } },
        { pickupAddress: { contains: options.search, mode: 'insensitive' } },
        { pickupCity: { contains: options.search, mode: 'insensitive' } },
        { pickupState: { contains: options.search, mode: 'insensitive' } },
        { deliveryAddress: { contains: options.search, mode: 'insensitive' } },
        { deliveryCity: { contains: options.search, mode: 'insensitive' } },
        { deliveryState: { contains: options.search, mode: 'insensitive' } },
        { vehicles: { some: { vin: { contains: options.search, mode: 'insensitive' } } } },
        { vehicles: { some: { make: { contains: options.search, mode: 'insensitive' } } } },
        { vehicles: { some: { model: { contains: options.search, mode: 'insensitive' } } } }
      ]
    }
    
    // Get total count for pagination
    const total = await prisma.quote.count({ where: whereClause })
    
    const quotes = await prisma.quote.findMany({
      where: whereClause,
      include: {
        vehicles: true,
        attachments: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: options?.limit,
      skip: options?.offset
    })
    
    return {
      quotes: quotes.map(transformQuote),
      total
    }
  } catch (error) {
    console.error('Error getting quotes by user ID:', error)
    return { quotes: [], total: 0 }
  }
}

export async function getQuoteById(id: number): Promise<Quote | null> {
  try {
    const quote = await prisma.quote.findUnique({
      where: { id },
      include: {
        vehicles: true,
        attachments: true,
        user: true
      }
    })
    
    if (!quote) return null
    
    const transformedQuote = transformQuote(quote)
    
    // Add customer information for backward compatibility
    transformedQuote.customer = {
      id: quote.user.id,
      first_name: quote.user.firstName,
      last_name: quote.user.lastName,
      email: quote.user.email,
      company: quote.user.company
    }
    
    return transformedQuote
  } catch (error) {
    console.error('Error getting quote by ID:', error)
    return null
  }
}

export async function getQuoteByQuoteId(quoteId: string): Promise<Quote | null> {
  try {
    const quote = await prisma.quote.findUnique({
      where: { quoteId },
      include: {
        vehicles: true,
        attachments: true,
        user: true
      }
    })
    
    if (!quote) return null
    
    const transformedQuote = transformQuote(quote)
    
    // Add customer information for backward compatibility
    transformedQuote.customer = {
      id: quote.user.id,
      first_name: quote.user.firstName,
      last_name: quote.user.lastName,
      email: quote.user.email,
      company: quote.user.company
    }
    
    return transformedQuote
  } catch (error) {
    console.error('Error getting quote by quote ID:', error)
    return null
  }
}

// Helper function to retry operations with exponential backoff
async function retryOperation<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: any
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error
      
      // Don't retry on certain errors
      if (error.code === 'P2025' || error.code === 'P2024') {
        throw error
      }
      
      if (attempt === maxRetries) {
        throw error
      }
      
      // Exponential backoff
      const delay = baseDelay * Math.pow(2, attempt - 1)
      console.log(`Retry attempt ${attempt} failed, retrying in ${delay}ms...`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError
}

export async function updateQuoteStatus(
  id: number, 
  status: 'requested' | 'sent' | 'accepted' | 'rejected',
  pricing?: { price_per_vehicle?: number; total_price?: number; valid_until?: string }
): Promise<Quote | null> {
  try {
    // First, update the quote status in a simple transaction with retry
    const result = await retryOperation(async () => {
      return await prisma.$transaction(async (tx) => {
      // Prepare update data
      const updateData: Prisma.QuoteUpdateInput = {
        status: status.toUpperCase() as any
      }
      
      // Add timestamp for status change
      if (status === 'sent') {
        updateData.sentAt = new Date()
      } else if (status === 'accepted' || status === 'rejected') {
        updateData.respondedAt = new Date()
      }
      
      // Add pricing if provided
      if (pricing) {
        if (pricing.price_per_vehicle !== undefined) {
          updateData.pricePerVehicle = pricing.price_per_vehicle
        }
        if (pricing.total_price !== undefined) {
          updateData.totalPrice = pricing.total_price
        }
        if (pricing.valid_until !== undefined) {
          updateData.validUntil = new Date(pricing.valid_until)
        }
      }
      
      // Update the quote
      const updatedQuote = await tx.quote.update({
        where: { id },
        data: updateData
      })
      
        return updatedQuote
      })
    })

    // Handle order and invoice creation separately for accepted quotes
    if (status === 'accepted') {
      try {
        await handleQuoteAcceptance(id, result)
      } catch (acceptanceError) {
        console.error('Error handling quote acceptance:', acceptanceError)
        // Don't fail the entire operation if order/invoice creation fails
      }
    }

    // Create notification for status change (outside transaction to avoid issues)
    try {
      const quote = result
      const { createQuoteNotification, createOrderUpdateNotification } = await import('./notifications')
      
      if (status === 'accepted') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Accepted',
          `Your quote ${quote.quoteId} has been accepted and orders are being processed`,
          true
        )
      } else if (status === 'rejected') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Rejected',
          `Your quote ${quote.quoteId} has been rejected. Please contact us for more information`,
          false
        )
      } else if (status === 'sent') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Available',
          `Your quote ${quote.quoteId} is ready for review`,
          true
        )
      }
      
      console.log(`✅ Notification created for quote ${quote.quoteId} status: ${status}`)
    } catch (notifError) {
      console.error('Error creating quote status notification:', notifError)
    }
    
    return await getQuoteById(id)
  } catch (error) {
    console.error('Error updating quote status:', error)
    return null
  }
}

// Helper function to handle quote acceptance (order creation only)
async function handleQuoteAcceptance(quoteId: number, updatedQuote: any) {
  try {
    // Check if orders already exist for this quote to prevent duplicates
    const existingOrders = await prisma.order.findMany({
      where: { quoteId }
    })
    
    if (existingOrders.length > 0) {
      console.log(`Orders already exist for quote ${quoteId}, skipping order creation`)
      return
    }
    
    // Create new orders only (no invoices)
    await createOrdersForQuote(quoteId, updatedQuote)
  } catch (error) {
    console.error('Error in handleQuoteAcceptance:', error)
    throw error
  }
}

// Helper function to create invoices for existing orders
async function createInvoicesForExistingOrders(quoteId: number, orders: any[]) {
  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: { vehicles: true }
  })
  
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]
    let vehicle = order.vehicle
    
    // If order doesn't have a vehicle (legacy), use the quote's first vehicle as fallback
    if (!vehicle && quote?.vehicles && quote.vehicles.length > 0) {
      vehicle = quote.vehicles[i] || quote.vehicles[0]
      console.log(`Using quote vehicle ${vehicle.id} for legacy order ${order.orderId}`)
    }
    
    if (!vehicle) {
      console.log(`Skipping order ${order.orderId} - no vehicle found in order or quote`)
      continue
    }
    
    await createInvoiceForOrder(order, vehicle, quote)
  }
}

// Helper function to create orders for a quote (with proper field mapping)
async function createOrdersForQuote(quoteId: number, updatedQuote: any) {
  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: { vehicles: true }
  })
  
  if (!quote || !quote.vehicles) {
    console.log(`No vehicles found for quote ${quoteId}`)
    return
  }
  
  console.log(`Processing quote acceptance for quote ${quote.quoteId} with ${quote.vehicles.length} vehicles`)
  
  // Generate all order IDs first to avoid conflicts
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
  
  // Create orders in a separate transaction
  const orders = await prisma.$transaction(async (tx) => {
    const createdOrders = []
    for (let i = 0; i < quote.vehicles.length; i++) {
      const vehicle = quote.vehicles[i]
      const orderId = `ORD-${today}-${(counter + i).toString().padStart(4, '0')}`
      
      console.log(`Creating order ${orderId} for vehicle ${vehicle.id} (${vehicle.year} ${vehicle.make} ${vehicle.model})`)
      
      // Calculate pricing for this specific vehicle
      let customerPrice = 0
      let pricePerVehicle = 0
      
      if (quote.totalPrice && quote.vehicles.length > 0) {
        customerPrice = Number(quote.totalPrice) / quote.vehicles.length
        pricePerVehicle = customerPrice
      } else if (quote.pricePerVehicle) {
        customerPrice = Number(quote.pricePerVehicle)
        pricePerVehicle = customerPrice
      }

      const order = await tx.order.create({
        data: {
          orderId,
          quoteId: updatedQuote.id,
          userId: updatedQuote.userId,
          vehicleId: vehicle.id,
          status: 'PENDING',
          customerPrice: customerPrice > 0 ? customerPrice : null,
          pricePerVehicle: pricePerVehicle > 0 ? pricePerVehicle : null,
          // These fields will be populated later during dispatch/carrier assignment
          carrierCost: null,
          carrierCostPerVehicle: null,
          margin: null,
          marginPercentage: null,
          carrierSelectionMethod: 'system'
        }
      })
      createdOrders.push(order)
      
      console.log(`Order created successfully: ${order.orderId} for vehicleId: ${order.vehicleId}`)
    }
    return createdOrders
  })
  
  console.log(`Created ${orders.length} individual orders for ${quote.vehicles.length} vehicles`)
  
  // Note: Invoices will be created later during order dispatch
  return orders
}

// Export function to create invoice for an order (used during dispatch)
// Export function to create invoice based on order during dispatch
export async function createInvoiceForDispatchedOrder(orderId: number) {
  try {
    // Get order with related data
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        vehicle: true,
        quote: {
          include: {
            vehicles: true
          }
        }
      }
    })

    if (!order) {
      throw new Error('Order not found')
    }

    // Check if invoice already exists
    const existingInvoice = await prisma.invoice.findFirst({
      where: { orderId: order.id }
    })

    // if exists then update that invoice to cancelled
    if (existingInvoice) {
      console.log(`Invoice already exists for order ${order.orderId}`)
      await prisma.invoice.update({
        where: { id: existingInvoice.id },
        data: { status: 'CANCELLED' }
      })
    }

    

    // Use order's customerPrice, fallback to quote pricing if needed
    let subtotal = 0
    if (order.customerPrice) {
      subtotal = Number(order.customerPrice)
    } else if (order.pricePerVehicle) {
      subtotal = Number(order.pricePerVehicle)
    } else if (order.quote?.pricePerVehicle) {
      subtotal = Number(order.quote.pricePerVehicle)
    } else {
      subtotal = 1000 // Default fallback
    }

    // Get tax rates based on user billing address
    const { getTaxRates } = await import('./invoices')
    const taxRates = await getTaxRates(order.user?.billingAddress)
    const gstAmount = (subtotal * taxRates.gstRate) / 100
    const pstAmount = (subtotal * taxRates.qstRate) / 100
    const totalTaxAmount = gstAmount + pstAmount
    const totalAmount = subtotal + totalTaxAmount

    console.log(`Creating invoice with Zoho integration for dispatched order ${order.orderId} - $${subtotal}`)

    // Use the Zoho-integrated createInvoice function from lib/invoices.ts
    const { createInvoice } = await import('./invoices')
    
    // Prepare line items for the invoice with correct snake_case format
    const lineItems = []
    if (order.vehicle) {
      // Single vehicle per order - create line item for this specific vehicle
      lineItems.push({
        description: `Vehicle Transport - ${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}${order.vehicle.vin ? ` (VIN: ${order.vehicle.vin})` : ''}`,
        quantity: 1,
        unit_price: subtotal,
        total_price: subtotal
      })
    } else {
      // Fallback if no vehicle is linked to the order
      lineItems.push({
        description: `Vehicle Transport Service - Order ${order.orderId}`,
        quantity: 1,
        unit_price: subtotal,
        total_price: subtotal
      })
    }

    // Create invoice using the Zoho-integrated function with correct snake_case field names
    const invoice = await createInvoice({
      order_id: order.id,
      user_id: order.userId,
      issue_date: new Date().toISOString(),
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      subtotal,
      tax_rate: taxRates.gstRate + taxRates.qstRate, // Combined for legacy compatibility
      tax_amount: totalTaxAmount,
      gst_rate: taxRates.gstRate,
      gst_amount: gstAmount,
      pst_rate: taxRates.qstRate,
      pst_amount: pstAmount,
      total_amount: totalAmount,
      terms: `Payment is due within 30 days of invoice date. Late payments may incur additional fees. All services are subject to our Terms of Service. Insurance coverage: $100,000 per vehicle.`,
      notes: `Invoice automatically generated for dispatched order ${order.orderId} - ${order.vehicle?.year || 'Vehicle'} ${order.vehicle?.make || ''} ${order.vehicle?.model || ''}`,
      line_items: lineItems
    })

    console.log(`Invoice created successfully with Zoho integration: ${invoice.invoiceId} for order ${order.orderId}${invoice.zohoInvoiceId ? ` (Zoho ID: ${invoice.zohoInvoiceId})` : ' (Zoho integration failed but local invoice created)'}`)
    return invoice

  } catch (error) {
    console.error('Error creating invoice for dispatched order:', error)
    throw error
  }
}

// Helper function to create a single invoice for an order (legacy function for existing flows)
export async function createInvoiceForOrder(order: any, vehicle: any, quote: any) {
  // Generate unique invoice ID
  const invoiceToday = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const lastInvoice = await prisma.invoice.findFirst({
    where: {
      invoiceId: {
        startsWith: `INV-${invoiceToday}-`
      }
    },
    orderBy: {
      invoiceId: 'desc'
    }
  })
  
  let invoiceCounter = 1
  if (lastInvoice) {
    const lastNumber = parseInt(lastInvoice.invoiceId.slice(-4))
    invoiceCounter = lastNumber + 1
  }
  
  const invoiceId = `INV-${invoiceToday}-${invoiceCounter.toString().padStart(4, '0')}`
  
  // Calculate per-vehicle pricing
  let subtotal = 0
  if (quote.totalPrice && quote.vehicles.length > 0) {
    subtotal = Number(quote.totalPrice) / quote.vehicles.length
  } else if (quote.pricePerVehicle) {
    subtotal = Number(quote.pricePerVehicle)
  } else {
    subtotal = 1000 // Default fallback
  }
  
  const taxRate = 8.7
  const taxAmount = (subtotal * taxRate) / 100
  const totalAmount = subtotal + taxAmount
  
  console.log(`Creating invoice ${invoiceId} for order ${order.orderId} - $${subtotal}`)
  
  // Create invoice in a separate transaction
  await prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        invoiceId,
        orderId: order.id,
        userId: order.userId,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        subtotal,
        taxRate,
        taxAmount,
        totalAmount,
        terms: 'Payment is due within 30 days of invoice date. Late payments may incur additional fees. All services are subject to our Terms of Service. Insurance coverage: $100,000 per vehicle.',
        notes: `Invoice automatically generated for accepted quote ${quote.quoteId} - ${vehicle.year} ${vehicle.make} ${vehicle.model}`
      }
    })
    
    // Create invoice line item
    await tx.invoiceLineItem.create({
      data: {
        invoiceId: invoice.id,
        description: 'Vehicle Transport Service',
        details: `${vehicle.year} ${vehicle.make} ${vehicle.model} - ${vehicle.transportType} Transport${vehicle.vin ? ` (VIN: ${vehicle.vin})` : ''}`,
        quantity: 1,
        unitPrice: subtotal,
        totalPrice: subtotal
      }
    })
    
    console.log(`✅ Invoice created successfully: ${invoice.invoiceId} for $${totalAmount.toFixed(2)}`)
  })
}

export async function addQuoteAttachment(data: {
  quote_id: number
  file_name: string
  file_path: string
  file_size?: number
  file_type?: string
  uploaded_by: number
}): Promise<QuoteAttachment | null> {
  try {
    const attachment = await prisma.quoteAttachment.create({
      data: {
        quoteId: data.quote_id,
        fileName: data.file_name,
        filePath: data.file_path,
        fileSize: data.file_size,
        fileType: data.file_type,
        uploadedBy: data.uploaded_by
      }
    })
    
    return transformQuoteAttachment(attachment)
  } catch (error) {
    console.error('Error adding quote attachment:', error)
    return null
  }
}

/**
 * Get quote summary for organization (organization-scoped)
 */
export async function getQuoteSummaryByOrganization(userId: number) {
  try {
    const organizationUserIds = await getOrganizationUserIds(userId)
    
    const [
      pendingQuotes,
      readyQuotes,
      totalQuotes,
      totalValueResult
    ] = await Promise.all([
      prisma.quote.count({
        where: { userId: { in: organizationUserIds }, status: 'REQUESTED' }
      }),
      prisma.quote.count({
        where: { userId: { in: organizationUserIds }, status: 'SENT' }
      }),
      prisma.quote.count({
        where: { userId: { in: organizationUserIds } }
      }),
      prisma.quote.aggregate({
        where: { userId: { in: organizationUserIds } },
        _sum: {
          totalPrice: true
        }
      })
    ])
    
    return {
      pending_quotes: pendingQuotes,
      ready_quotes: readyQuotes,
      total_value: totalValueResult._sum.totalPrice || 0,
      total_quotes: totalQuotes
    }
  } catch (error) {
    console.error('Error getting quote summary:', error)
    return {
      pending_quotes: 0,
      ready_quotes: 0,
      total_value: 0,
      total_quotes: 0
    }
  }
}

// Backward compatibility functions
export const getQuotesByUserId = getQuotesByOrganization;
export const getQuoteSummary = getQuoteSummaryByOrganization;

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

// Helper function to transform Prisma quote to legacy format
export function transformQuote(quote: any): Quote {
  return {
    ...quote,
    quote_id: quote.quoteId,
    user_id: quote.userId,
    status: quote.status.toLowerCase(),
    pickup_address: quote.pickupAddress,
    pickup_city: quote.pickupCity,
    pickup_state: quote.pickupState,
    pickup_zip: quote.pickupZip,
    pickup_date: quote.pickupDate?.toISOString(),
    pickup_contact_name: quote.pickupContactName,
    pickup_contact_phone: quote.pickupContactPhone,
    pickup_contact_email: quote.pickupContactEmail,
    pickup_instructions: quote.pickupInstructions,
    delivery_address: quote.deliveryAddress,
    delivery_city: quote.deliveryCity,
    delivery_state: quote.deliveryState,
    delivery_zip: quote.deliveryZip,
    delivery_date: quote.deliveryDate?.toISOString(),
    delivery_contact_name: quote.deliveryContactName,
    delivery_contact_phone: quote.deliveryContactPhone,
    delivery_contact_email: quote.deliveryContactEmail,
    delivery_instructions: quote.deliveryInstructions,
    price_per_vehicle: quote.pricePerVehicle?.toNumber(),
    total_price: quote.totalPrice?.toNumber(),
    valid_until: quote.validUntil?.toISOString(),
    
    // Carrier cost fields
    carrier_cost: quote.carrierCost?.toNumber(),
    carrierCost: quote.carrierCost?.toNumber(),
    carrier_cost_per_vehicle: quote.carrierCostPerVehicle?.toNumber(),
    carrierCostPerVehicle: quote.carrierCostPerVehicle?.toNumber(),
    selected_carrier_quote_id: quote.selectedCarrierQuoteId,
    selectedCarrierQuoteId: quote.selectedCarrierQuoteId,
    margin: quote.margin?.toNumber(),
    margin_percentage: quote.marginPercentage?.toNumber(),
    marginPercentage: quote.marginPercentage?.toNumber(),
    profit: quote.profit?.toNumber(),
    
    // Carrier selection metadata
    carrierSelectionMethod: quote.carrierSelectionMethod,
    carrier_selection_method: quote.carrierSelectionMethod,
    carrierSelectedBy: quote.carrierSelectedBy,
    carrier_selected_by: quote.carrierSelectedBy,
    special_instructions: quote.specialInstructions,
    internal_notes: quote.internalNotes,
    requested_at: quote.requestedAt.toISOString(),
    sent_at: quote.sentAt?.toISOString(),
    responded_at: quote.respondedAt?.toISOString(),
    created_at: quote.createdAt.toISOString(),
    updated_at: quote.updatedAt.toISOString(),
    vehicles: quote.vehicles?.map(transformQuoteVehicle),
    attachments: quote.attachments?.map(transformQuoteAttachment)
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

// Helper function to transform Prisma quote attachment to legacy format
function transformQuoteAttachment(attachment: any): QuoteAttachment {
  return {
    ...attachment,
    quote_id: attachment.quoteId,
    file_name: attachment.fileName,
    file_path: attachment.filePath,
    file_size: attachment.fileSize,
    file_type: attachment.fileType,
    uploaded_by: attachment.uploadedBy,
    created_at: attachment.createdAt.toISOString()
  }
}