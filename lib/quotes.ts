import { getInvoiceById } from './invoices'
import { prisma } from './prisma'
import { Prisma, Quote as PrismaQuote, QuoteVehicle as PrismaQuoteVehicle, QuoteAttachment as PrismaQuoteAttachment } from '@prisma/client'
import {
  getOrganizationInfo,
  getOrganizationUserIds,
  provisionSignupOrganizationMembership,
} from './organization'
import { buildEstimatedDateValuesFromTransit } from './utils/date-time'

export interface Quote extends PrismaQuote {
  vehicles?: QuoteVehicle[]
  attachments?: QuoteAttachment[]
  quoteNotes?: QuoteNote[]
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
    phone?: string
    contact?: string
  }
  assignedCarrierQuoteId?: string
  transitDays?: string
  // Updated interface to include phone and contact fields
  user?: {
    id: number
    firstName: string
    lastName: string
    email: string
    company: string
  }
}

export interface QuoteVehicle extends PrismaQuoteVehicle {}

export interface QuoteNote {
  id: string
  quoteId: number
  content: string
  type: string
  authorId?: number
  authorName: string
  activityType?: string
  oldValue?: string
  newValue?: string
  isInternal: boolean
  priority?: string
  createdAt: Date
  updatedAt: Date
  author?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
}


export interface CreateQuoteData {
  user_id: number
  organization_id?: number
  dealer_name?: string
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
    type: string
    condition: 'running' | 'non-running'
    transport_type: 'open' | 'enclosed'
  }[]
}

const quoteOrganizationInclude = {
  select: { id: true, name: true },
} as const

/** Customer label is the quote's organization, not User.company (stale across multi-org). */
export function buildQuoteCustomer(quote: {
  organizationId?: number | null
  organization?: { id?: number; name?: string | null } | null
  user?: {
    id: number
    firstName?: string | null
    lastName?: string | null
    email?: string | null
    company?: string | null
    phone?: string | null
  } | null
}) {
  const user = quote.user
  const orgName = quote.organization?.name?.trim() || ''
  const personName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim()
  const displayName = orgName || user?.company?.trim() || personName || 'Unknown Customer'
  const orgId = quote.organization?.id ?? quote.organizationId ?? null

  return {
    id: orgId || user?.id,
    name: displayName,
    first_name: user?.firstName || '',
    last_name: user?.lastName || '',
    email: user?.email || '',
    company: displayName,
    phone: user?.phone || undefined,
    contact: personName || displayName,
  }
}

// Helper function to generate unique quote ID (must use `tx` when called inside an interactive transaction)
async function generateQuoteId(tx: Prisma.TransactionClient): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  
  // Find the highest quote number for today
  const lastQuote = await tx.quote.findFirst({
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

    const normalizeOrgId = (id: number | undefined): number | undefined => {
      if (id === undefined || id === null || Number.isNaN(id) || id === 0) return undefined
      return id
    }

    // Prefer explicit org only when it is a real organizations.id (not legacy "user id as org").
    let fromRequest = normalizeOrgId(data.organization_id)
    if (fromRequest === data.user_id) {
      fromRequest = undefined
    }

    let resolvedOrgId: number | null =
      fromRequest ?? (await getOrganizationInfo(data.user_id))?.organizationId ?? null

    if (resolvedOrgId != null) {
      const org = await prisma.organization.findUnique({
        where: { id: resolvedOrgId },
        select: { id: true },
      })
      if (!org) {
        console.warn(
          `DB: organization_id ${resolvedOrgId} not found; will try to heal or omit organization`
        )
        resolvedOrgId = null
      }
    }

    if (resolvedOrgId == null) {
      // Never match an org by User.company for users who already belong to one —
      // company stays on the original org (e.g. Ste-Marie) after switching to another.
      const existingMembership = await (prisma as any).organizationMembership.findFirst({
        where: { userId: data.user_id, portalStatus: 'ACTIVE' },
        select: { organizationId: true },
        orderBy: { updatedAt: 'desc' },
      })
      if (existingMembership?.organizationId) {
        resolvedOrgId = existingMembership.organizationId
      } else {
        const dbUser = await prisma.user.findUnique({
          where: { id: data.user_id },
          select: { company: true, role: true },
        })
        if (dbUser?.role === 'CUSTOMER') {
          const provisioned = await provisionSignupOrganizationMembership(
            data.user_id,
            dbUser.company || 'Organization',
            { setAsActiveOrganization: false }
          )
          if (provisioned) {
            resolvedOrgId =
              (await getOrganizationInfo(data.user_id))?.organizationId ??
              provisioned.organizationId
          }
        }
      }
    }

    if (resolvedOrgId != null) {
      const org = await prisma.organization.findUnique({
        where: { id: resolvedOrgId },
        select: { id: true },
      })
      if (!org) resolvedOrgId = null
    }

    const result = await prisma.$transaction(
      async (tx) => {
      // Generate unique quote ID
      console.log('DB: Generating quote ID')
      const quoteId = await generateQuoteId(tx)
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
      
      // Calculate valid until date (2 weeks from now)
      const validUntilDate = new Date()
      validUntilDate.setDate(validUntilDate.getDate() + 14) // Add 14 days (2 weeks)
      
      const quote = await tx.quote.create({
        data: {
          quoteId,
          userId: data.user_id,
          organizationId: resolvedOrgId,
          ...(data.dealer_name ? ({ dealerName: data.dealer_name } as any) : {}),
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
          specialInstructions: data.special_instructions,
          validUntil: validUntilDate
        }
      })
      await tx.quoteNote.create({
        data: {
          quoteId: quote.id,
          content: `Quote created (${quote.quoteId})`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'quote_created',
          isInternal: true,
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
            type: vehicle.type,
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
              type: vehicle.type || '',
              condition: vehicle.condition === 'running' ? 'RUNNING' : 'NON_RUNNING',
              transportType: vehicle.transport_type === 'open' ? 'OPEN' : 'ENCLOSED'
            }
          })
        })
      )
      
      console.log('DB: All vehicles created successfully')
      
      return { quote, vehicles }
    },
    {
      maxWait: 15_000,
      timeout: 30_000,
    }
    )
    
    console.log('DB: Transaction completed successfully')
    
    // Fetch the complete quote with vehicles
    const completeQuote = await getQuoteById(result.quote.id)
    return completeQuote
  } catch (error: unknown) {
    console.error('Error creating quote:', error)
    if (error instanceof Error) {
      console.error('Error details:', error.message)
      if (error.stack) {
        console.error('Error stack:', error.stack)
      }
    } else {
      console.error('Error details: Unknown error')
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

    const whereClause: Prisma.QuoteWhereInput = organizationInfo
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
    
    // Add search functionality
    if (options?.search) {
      ;(whereClause as any).AND = [
        ...((whereClause as any).AND || []),
        {
          OR: [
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
      ]
    }
    
    // Get total count for pagination
    const total = await prisma.quote.count({ where: whereClause })
    
    const quotes = await prisma.quote.findMany({
      where: whereClause,
      include: {
        vehicles: true,
        // attachments relation does not exist on Quote model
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
    console.log('🔍 [getQuoteById] Fetching quote with id:', id)
    const quote = await prisma.quote.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: {
        vehicles: true,
        quoteNotes: {
          orderBy: { createdAt: 'desc' }
        },
        // attachments relation does not exist on Quote model
        user: true,
        assignedVaUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        },
        organization: quoteOrganizationInclude,
      }
    })
    
    console.log('🔍 [getQuoteById] Raw quote from DB:', { 
      id: quote?.id, 
      quoteId: quote?.quoteId, 
      status: quote?.status,
      internalNotes: quote?.internalNotes
    })
    
    if (!quote) return null
    
    const transformedQuote = transformQuote(quote)
    console.log('🔍 [getQuoteById] Transformed quote:', { 
      id: transformedQuote?.id, 
      quoteId: transformedQuote?.quoteId, 
      status: transformedQuote?.status 
    })
    
    // Add customer information for backward compatibility
    transformedQuote.customer = buildQuoteCustomer(quote) as any

    ;(transformedQuote as any).assigned_va = quote.assignedVaUser
      ? `${quote.assignedVaUser.firstName || ''} ${quote.assignedVaUser.lastName || ''}`.trim()
      : 'Unassigned'
    ;(transformedQuote as any).assigned_va_user_id = quote.assignedVaUserId || null
    
    return transformedQuote
  } catch (error) {
    console.error('Error getting quote by ID:', error)
    return null
  }
}

export async function getQuoteByQuoteId(quoteId: string): Promise<Quote | null> {
  try {
    const quote = await prisma.quote.findFirst({
      where: {
        quoteId,
        deletedAt: null
      },
      include: {
        vehicles: true,
        quoteNotes: {
          orderBy: { createdAt: 'desc' }
        },
        // attachments relation does not exist on Quote model
        user: true,
        assignedVaUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        },
        organization: quoteOrganizationInclude,
      }
    })
    
    if (!quote) return null
    
    const transformedQuote = transformQuote(quote)
    
    // Add customer information for backward compatibility
    transformedQuote.customer = buildQuoteCustomer(quote) as any

    ;(transformedQuote as any).assigned_va = quote.assignedVaUser
      ? `${quote.assignedVaUser.firstName || ''} ${quote.assignedVaUser.lastName || ''}`.trim()
      : 'Unassigned'
    ;(transformedQuote as any).assigned_va_user_id = quote.assignedVaUserId || null
    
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
    } catch (error: unknown) {
      lastError = error
      
      // Don't retry on certain errors
      if (error instanceof Error) {
        const errorMsg = error.message
        if (errorMsg.includes('P2025') || errorMsg.includes('P2024')) {
          throw error
        }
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
  status: 'requested' | 'sent' | 'accepted' | 'rejected' | 'cancelled',
  pricing?: { price_per_vehicle?: number; total_price?: number; valid_until?: string; transit_days?: string }
): Promise<Quote | null> {
  try {
    console.log('🔍 [updateQuoteStatus] Starting with:', { id, status, pricing })
    
    // Prepare update data
    const updateData: Prisma.QuoteUpdateInput = {
      status: status.toUpperCase() as any
    }
    
    // Add timestamp for status change
    if (status === 'sent') {
      updateData.sentAt = new Date()
    } else if (status === 'accepted' || status === 'rejected' || status === 'cancelled') {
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
      if (pricing.transit_days !== undefined) {
        updateData.transitDays = pricing.transit_days
      }
    }
    
    // Update the quote directly (no transaction to avoid timeout)
    console.log('🔍 [updateQuoteStatus] Updating quote directly...')
    const result = await prisma.quote.update({
      where: { id },
      data: updateData
    })
    
    console.log('🔍 [updateQuoteStatus] Database update result:', { 
      id: result.id, 
      quoteId: result.quoteId, 
      status: result.status 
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

    // Create notification for status change (outside transaction to avoid issues).
    // Respect explicit quote email flag: send only when true.
    try {
      const quote = result
      const { createQuoteNotification, createOrderUpdateNotification } = await import('./notifications')
      const quoteMeta = await prisma.quote.findUnique({
        where: { id },
        select: { emailNotificationSent: true }
      })
      const shouldNotifyQuoteStatus = quoteMeta?.emailNotificationSent === true
      
      if (!shouldNotifyQuoteStatus) {
        console.log(`ℹ️ Skipping quote status notification for ${quote.quoteId} (email flag disabled)`)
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
        const { sendQuoteReadyEmailIfRequested } = await import('./quote-status-email')
        await sendQuoteReadyEmailIfRequested(id)
      } else if (status === 'cancelled') {
        await createQuoteNotification(
          quote.userId,
          quote.quoteId,
          'Quote Cancelled',
          `Your quote ${quote.quoteId} has been cancelled`,
          false,
          { skipDelivery: true }
        )
      }
      
      console.log(`✅ Notification created for quote ${quote.quoteId} status: ${status}`)
    } catch (notifError) {
      console.error('Error creating quote status notification:', notifError)
    }
    
    console.log('🔍 [updateQuoteStatus] Fetching updated quote from DB...')
    const finalQuote = await getQuoteById(id)
    console.log('🔍 [updateQuoteStatus] Final quote result:', { 
      id: finalQuote?.id, 
      quoteId: finalQuote?.quoteId, 
      status: finalQuote?.status 
    })

    if (finalQuote?.id) {
      const { syncInquiryBridgeOnQuoteUpdate } = await import(
        './services/inquiry-webhook-service'
      )
      syncInquiryBridgeOnQuoteUpdate(finalQuote.id)
    }

    return finalQuote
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
  // Import the correct invoice creation function
  const { createInvoiceForOrder } = await import('./invoices')
  
  for (const order of orders) {
    if (!order.id) {
      console.log(`Skipping order without ID`)
      continue
    }
    
    try {
      await createInvoiceForOrder(order.id)
      console.log(`Invoice created for order ${order.orderId}`)
    } catch (error) {
      console.error(`Error creating invoice for order ${order.orderId}:`, error)
      // Don't fail the entire process if one invoice creation fails
    }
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
  
  const counter = await getNextOrderSequence()

  const assignedCarrierQuote = await prisma.carrierQuote.findFirst({
    where: {
      quoteId: quote.id,
      assignedToQuote: true,
      assignmentPriority: 1,
    },
  })
  const transitDaysString =
    assignedCarrierQuote?.transitDays ||
    quote.transitDays ||
    null
  const estimatedDates = buildEstimatedDateValuesFromTransit(transitDaysString, new Date())
  
  // Create orders in a separate transaction
  const orders = await prisma.$transaction(async (tx) => {
    const createdOrders = []
    for (let i = 0; i < quote.vehicles.length; i++) {
      const vehicle = quote.vehicles[i]
      const orderId = `ORD-${counter + i}`
      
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
          organizationId: updatedQuote.organizationId || null,
          vehicleId: vehicle.id,
          assignedVaUserId: quote.assignedVaUserId || updatedQuote.assignedVaUserId || null,
          status: 'PENDING',
          customerPrice: customerPrice > 0 ? customerPrice : null,
          pricePerVehicle: pricePerVehicle > 0 ? pricePerVehicle : null,
          // These fields will be populated later during dispatch/carrier assignment
          carrierCost: null,
          carrierCostPerVehicle: null,
          margin: null,
          marginPercentage: null,
          carrierSelectionMethod: 'system',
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
          orderId: order.id,
          content: `Order created from accepted quote ${quote.quoteId} for ${vehicle.year} ${vehicle.make} ${vehicle.model}.`,
          type: 'ORDER_CREATION',
          authorName: 'System',
          activityType: 'order_creation',
          isInternal: true,
          newValue: order.orderId,
        }
      })
      createdOrders.push(order)
      
      console.log(`Order created successfully: ${order.orderId} for vehicleId: ${order.vehicleId}`)
    }
    return createdOrders
  })
  
  console.log(`Created ${orders.length} individual orders for ${quote.vehicles.length} vehicles`)

  const { syncInquiryBridgeOnQuoteConvert } = await import(
    './services/inquiry-webhook-service'
  )
  syncInquiryBridgeOnQuoteConvert(quoteId)
  
  // Copy vehicle-specific documents to each order
  for (const order of orders) {
    if (order && order.vehicleId) {
      try {
        await copyVehicleDocumentsToOrder(order.id, order.vehicleId, quoteId)
        console.log(`Vehicle-specific documents copied for order ${order.orderId}`)
      } catch (docError: any) {
        console.error(`Error copying documents for order ${order.orderId}:`, docError)
        // Don't fail the order creation if document copying fails
      }
    }
  }
  
  // Create main invoices and Zoho vendor POs for each order
  for (const order of orders) {
    try {
      const { createInvoiceForOrder } = await import('./invoices')
      await createInvoiceForOrder(order.id)
      console.log(`Invoice created for order ${order.orderId}`)
    } catch (invoiceError: any) {
      console.error(`Error creating invoice for order ${order.orderId}:`, invoiceError)
      // Don't fail the order creation if invoice creation fails
    }
  }

  return orders
}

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

// Note: Invoice creation is now handled by createInvoiceForOrder() in lib/invoices.ts
// which uses delivery address for tax calculation and includes all tax types (GST, QST, HST, PST)


/**
 * Get quote summary for organization (organization-scoped)
 */
export async function getQuoteSummaryByOrganization(userId: number) {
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
    const baseWhere: Prisma.QuoteWhereInput = organizationInfo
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
    
    const [
      pendingQuotes,
      readyQuotes,
      totalQuotes,
      totalValueResult
    ] = await Promise.all([
      prisma.quote.count({
        where: { AND: [baseWhere, { status: 'REQUESTED' }] }
      }),
      prisma.quote.count({
        where: { AND: [baseWhere, { status: 'SENT' }] }
      }),
      prisma.quote.count({
        where: baseWhere
      }),
      prisma.quote.aggregate({
        where: baseWhere,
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
  const nextSequence = await getNextOrderSequence()
  return `ORD-${nextSequence}`
}

// Helper function to transform Prisma quote to legacy format
export function transformQuote(quote: any): Quote {
  console.log('🔍 [transformQuote] Input quote status:', quote.status)
  const transformedStatus = quote.status === 'CANCELLED' ? 'CANCELLED' : quote.status.toLowerCase()
  console.log('🔍 [transformQuote] Transformed status:', transformedStatus)
  
  return {
    ...quote,
    quote_id: quote.quoteId,
    user_id: quote.userId,
    status: transformedStatus,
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
    dealer_name: quote.dealerName,
    dealerName: quote.dealerName,
    internal_notes: quote.internalNotes,
    requested_at: quote.requestedAt.toISOString(),
    sent_at: quote.sentAt?.toISOString(),
    responded_at: quote.respondedAt?.toISOString(),
    transit_days: quote.transitDays,
    transitDays: quote.transitDays,
    created_at: quote.createdAt.toISOString(),
    updated_at: quote.updatedAt.toISOString(),
    vehicles: quote.vehicles?.map(transformQuoteVehicle),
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
