import { prisma } from './prisma'
import { Prisma, Quote as PrismaQuote, QuoteVehicle as PrismaQuoteVehicle, QuoteAttachment as PrismaQuoteAttachment } from '@prisma/client'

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
  
  delivery_address: string
  delivery_city: string
  delivery_state: string
  delivery_zip: string
  delivery_date?: string
  delivery_contact_name?: string
  delivery_contact_phone?: string
  delivery_contact_email?: string
  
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
          deliveryAddress: data.delivery_address,
          deliveryCity: data.delivery_city,
          deliveryState: data.delivery_state,
          deliveryZip: data.delivery_zip,
          deliveryDate: data.delivery_date ? new Date(data.delivery_date) : null,
          deliveryContactName: data.delivery_contact_name,
          deliveryContactPhone: data.delivery_contact_phone,
          deliveryContactEmail: data.delivery_contact_email,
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

export async function getQuotesByUserId(userId: number, status?: string): Promise<Quote[]> {
  try {
    const whereClause: Prisma.QuoteWhereInput = {
      userId
    }
    
    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }
    
    const quotes = await prisma.quote.findMany({
      where: whereClause,
      include: {
        vehicles: true,
        attachments: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    
    return quotes.map(transformQuote)
  } catch (error) {
    console.error('Error getting quotes by user ID:', error)
    return []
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

export async function updateQuoteStatus(
  id: number, 
  status: 'requested' | 'sent' | 'accepted' | 'rejected',
  pricing?: { price_per_vehicle?: number; total_price?: number; valid_until?: string }
): Promise<Quote | null> {
  try {
    const result = await prisma.$transaction(async (tx) => {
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
      
      // If quote is accepted, create an order
      if (status === 'accepted') {
        const orderId = await generateOrderId()
        
        await tx.order.create({
          data: {
            orderId,
            quoteId: updatedQuote.id,
            userId: updatedQuote.userId
          }
        })
      }
      
      return updatedQuote
    })
    
    return await getQuoteById(id)
  } catch (error) {
    console.error('Error updating quote status:', error)
    return null
  }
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

export async function getQuoteSummary(userId: number) {
  try {
    const [
      pendingQuotes,
      readyQuotes,
      totalQuotes,
      totalValueResult
    ] = await Promise.all([
      prisma.quote.count({
        where: { userId, status: 'REQUESTED' }
      }),
      prisma.quote.count({
        where: { userId, status: 'SENT' }
      }),
      prisma.quote.count({
        where: { userId }
      }),
      prisma.quote.aggregate({
        where: { userId },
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
function transformQuote(quote: any): Quote {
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