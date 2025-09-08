import { prisma } from './prisma'
import { Prisma, Invoice as PrismaInvoice, InvoiceLineItem as PrismaInvoiceLineItem } from '@prisma/client'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { getOrganizationUserIds } from './organization'

// Tax rate lookup function based on delivery address
export async function getTaxRates(deliveryAddress: any): Promise<{
  gstRate: number, 
  qstRate: number, 
  hstRate: number, 
  pstRate: number, 
  zohoTaxId?: string
}> {

  if (!deliveryAddress || !deliveryAddress.province || !deliveryAddress.country) {
    console.warn('Invalid delivery address for tax lookup, using default rates')
    return { 
      gstRate: 5.0, 
      qstRate: 0.0, 
      hstRate: 0.0, 
      pstRate: 0.0, 
      zohoTaxId: "30379000000251340" 
    } // Default Canadian rates with fallback tax ID
  }

  console.log('Delivery address:', deliveryAddress)
  
  // get intial of 2 characters of the province
  const province = deliveryAddress.province.trim().toUpperCase().slice(0, 2)
  const country = deliveryAddress.country.trim().toUpperCase()

  console.log('Province:', province)
  console.log('Country:', country)
  
  try {
    const taxRate = await prisma.taxRate.findFirst({
      where: {
        stateCode: province,
        country: country === 'CANADA' ? 'CA' : country
      }
    })

    console.log('Tax rate:', taxRate)
    console.log('Tax rate gstRate:', taxRate?.gstRate)
    console.log('Tax rate qstRate:', taxRate?.qstRate)
    console.log('Tax rate hstRate:', taxRate?.hstRate)
    console.log('Tax rate pstRate:', taxRate?.pstRate)
    console.log('Tax rate zohoTaxId:', taxRate?.zohoTaxId)
    if (taxRate) {
      return {
        gstRate: Number(taxRate.gstRate || 0),
        qstRate: Number(taxRate.qstRate || 0),
        hstRate: Number(taxRate.hstRate || 0),
        pstRate: Number(taxRate.pstRate || 0),
        zohoTaxId: taxRate.zohoTaxId || "30379000000251340" // Use stored Zoho tax ID or fallback
      }
    } else {
      console.warn(`No tax rates found for ${province}, ${country}, using defaults`)
      // Default Canadian tax rates with fallback tax ID
      return { 
        gstRate: 5.0, 
        qstRate: 0.0, 
        hstRate: 0.0, 
        pstRate: 0.0, 
        zohoTaxId: "30379000000251340" 
      }
    }
  } catch (error) {
    console.error('Error fetching tax rates:', error)
    return { 
      gstRate: 5.0, 
      qstRate: 0.0, 
      hstRate: 0.0, 
      pstRate: 0.0, 
      zohoTaxId: "30379000000251340" 
    } // Default fallback
  }
}

export interface Invoice extends PrismaInvoice {
  lineItems?: InvoiceLineItem[]
  order?: {
    id: number
    orderId: string
    quoteId: number
    vehicleId?: number
    status: string
    vehicle?: {
      id: number
      year: number
      make: string
      model: string
      vin?: string
      condition: string
      transportType: string
    }
    quote?: {
      id: number
      quoteId: string
      pickupAddress: string
      pickupCity: string
      pickupState: string
      deliveryAddress: string
      deliveryCity: string
      deliveryState: string
      totalPrice?: number
      vehicles?: Array<{
        id: number
        year: number
        make: string
        model: string
        vin?: string
        condition: string
        transportType: string
      }>
    }
  }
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

export interface InvoiceLineItem extends PrismaInvoiceLineItem {}

export interface CreateInvoiceData {
  order_id: number
  user_id: number
  issue_date?: string
  due_date?: string
  subtotal: number
  tax_rate: number
  tax_amount: number
  gst_rate?: number
  gst_amount?: number
  qst_rate?: number
  qst_amount?: number
  hst_rate?: number
  hst_amount?: number
  pst_rate?: number
  pst_amount?: number
  total_amount: number
  terms?: string
  notes?: string
  from_company_name?: string
  from_street_address?: string
  from_city?: string
  from_province?: string
  from_postal_code?: string
  from_country?: string
  from_phone?: string
  from_email?: string
  from_tax_id?: string
  zoho_tax_id?: string
  line_items: {
    description: string
    details?: string
    quantity: number
    unit_price: number
    total_price: number
  }[]
}

// Helper function to generate unique invoice ID
async function generateInvoiceId(): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  
  // Find the highest invoice number for today
  const lastInvoice = await prisma.invoice.findFirst({
    where: {
      invoiceId: {
        startsWith: `INV-${today}-`
      }
    },
    orderBy: {
      invoiceId: 'desc'
    }
  })
  
  let counter = 1
  if (lastInvoice) {
    const lastNumber = parseInt(lastInvoice.invoiceId.slice(-4))
    counter = lastNumber + 1
  }
  
  return `INV-${today}-${counter.toString().padStart(4, '0')}`
}

export async function createInvoice(data: CreateInvoiceData): Promise<Invoice | null> {
  try {
    console.log('DB: Starting invoice creation transaction')
    
    const result = await prisma.$transaction(async (tx) => {
      // Generate unique invoice ID
      console.log('DB: Generating invoice ID')
      const invoiceId = await generateInvoiceId()
      console.log('DB: Generated invoice ID:', invoiceId)
      
      // Set dates
      const issueDate = data.issue_date ? new Date(data.issue_date) : new Date()
      const dueDate = data.due_date ? new Date(data.due_date) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
      
      // Create invoice
      console.log('DB: Creating invoice with data:', {
        invoiceId,
        orderId: data.order_id,
        userId: data.user_id,
        subtotal: data.subtotal,
        totalAmount: data.total_amount
      })
      
      const invoice = await tx.invoice.create({
        data: {
          invoiceId,
          orderId: data.order_id,
          userId: data.user_id,
          issueDate,
          dueDate,
          subtotal: data.subtotal,
          taxRate: data.tax_rate,
          taxAmount: data.tax_amount,
          gstRate: data.gst_rate || 0,
          gstAmount: data.gst_amount || 0,
          qstRate: data.qst_rate || 0,
          qstAmount: data.qst_amount || 0,
          hstRate: data.hst_rate || 0,
          hstAmount: data.hst_amount || 0,
          pstRate: data.pst_rate || 0,
          pstAmount: data.pst_amount || 0,
          totalAmount: data.total_amount,
          terms: data.terms,
          notes: data.notes,
          fromCompanyName: data.from_company_name,
          fromStreetAddress: data.from_street_address,
          fromCity: data.from_city,
          fromProvince: data.from_province,
          fromPostalCode: data.from_postal_code,
          fromCountry: data.from_country,
          fromPhone: data.from_phone,
          fromEmail: data.from_email,
          fromTaxId: data.from_tax_id
        }
      })
      
      console.log('DB: Invoice created successfully with ID:', invoice.id)
      
      // Create line items
      console.log('DB: Creating', data.line_items.length, 'line items')
      const lineItems = await Promise.all(
        data.line_items.map(item => {
          console.log('DB: Creating line item:', {
            invoiceId: invoice.id,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            totalPrice: item.total_price
          })
          
          return tx.invoiceLineItem.create({
            data: {
              invoiceId: invoice.id,
              description: item.description,
              details: item.details,
              quantity: item.quantity,
              unitPrice: item.unit_price,
              totalPrice: item.total_price
            }
          })
        })
      )
      
      console.log('DB: All line items created successfully')
      
      return { invoice, lineItems }
    })
    
    console.log('DB: Transaction completed successfully')
    
    // Create Zoho Books invoice
    try {
      console.log('Creating Zoho Books invoice for invoice ID:', result.invoice.id);
      
      // Get user with Zoho contact information
      const user = await prisma.user.findUnique({
        where: { id: data.user_id },
        select: {
          zohoContactId: true,
          zohoBillingAddressId: true,
          role: true
        }
      });

      if (user && user.zohoContactId && user.role === 'CUSTOMER') {
        // Prepare invoice data for Zoho
        const zohoInvoiceData = {
          userId: data.user_id,
          invoiceNumber: result.invoice.invoiceId,
          issueDate: result.invoice.issueDate,
          subtotal: data.subtotal,
          taxAmount: data.tax_amount,
          totalAmount: data.total_amount,
          notes: data.notes,
          terms: data.terms,
          lineItems: data.line_items.map(item => ({
            description: item.description,
            details: item.details,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            totalPrice: item.total_price
          }))
        };

        const zohoResult = await zohoBooksService.createInvoiceFromInvoice(
          zohoInvoiceData,
          {
            zohoContactId: user.zohoContactId,
            zohoBillingAddressId: user.zohoBillingAddressId || undefined
          },
          data.zoho_tax_id || "30379000000251340"
        );

        // Update invoice with Zoho invoice ID
        await prisma.invoice.update({
          where: { id: result.invoice.id },
          data: {
            zohoInvoiceId: zohoResult.invoiceId
          }
        });

        console.log('Successfully created Zoho Books invoice:', zohoResult.invoiceId);
      } else {
        console.log('User does not have Zoho contact ID or is not a customer, skipping Zoho invoice creation');
      }
    } catch (zohoError) {
      console.error('Failed to create Zoho Books invoice (continuing with local invoice):', zohoError);
      // Continue with invoice creation even if Zoho fails
    }
    
    // Fetch the complete invoice with relations
    const completeInvoice = await getInvoiceById(result.invoice.id)
    return completeInvoice
  } catch (error) {
    console.error('Error creating invoice:', error)
    console.error('Error details:', error.message)
    if (error.stack) {
      console.error('Error stack:', error.stack)
    }
    return null
  }
}

export async function getInvoicesByUserId(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
  }
): Promise<{ invoices: Invoice[]; total: number }> {
  try {
    // Get all user IDs in the organization
    const organizationUserIds = await getOrganizationUserIds(userId)
    
    const whereClause: Prisma.InvoiceWhereInput = {
      userId: { in: organizationUserIds }
    }
    
    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }
    
    // Add search functionality
    if (options?.search) {
      whereClause.OR = [
        { invoiceId: { contains: options.search, mode: 'insensitive' } },
        { paymentMethod: { contains: options.search, mode: 'insensitive' } },
        { paymentReference: { contains: options.search, mode: 'insensitive' } },
        { order: { orderId: { contains: options.search, mode: 'insensitive' } } },
        { order: { vehicle: { vin: { contains: options.search, mode: 'insensitive' } } } },
        { order: { vehicle: { make: { contains: options.search, mode: 'insensitive' } } } },
        { order: { vehicle: { model: { contains: options.search, mode: 'insensitive' } } } },
        { order: { quote: { vehicles: { some: { vin: { contains: options.search, mode: 'insensitive' } } } } } },
        { order: { quote: { vehicles: { some: { make: { contains: options.search, mode: 'insensitive' } } } } } },
        { order: { quote: { vehicles: { some: { model: { contains: options.search, mode: 'insensitive' } } } } } }
      ]
    }
    
    // Get total count for pagination
    const total = await prisma.invoice.count({ where: whereClause })
    
    const invoices = await prisma.invoice.findMany({
      where: whereClause,
      include: {
        lineItems: true,
        order: {
          include: {
            vehicle: true, // Include the specific vehicle for this order
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: options?.limit,
      skip: options?.offset
    })
    
    return {
      invoices: invoices.map(transformInvoice),
      total
    }
  } catch (error) {
    console.error('Error getting invoices by user ID:', error)
    return { invoices: [], total: 0 }
  }
}

export async function getInvoiceById(id: number): Promise<Invoice | null> {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        lineItems: true,
        order: {
          include: {
            vehicle: true, // Include the specific vehicle for this order
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        },
        user: true
      }
    })
    
    if (!invoice) return null
    
    const transformedInvoice = transformInvoice(invoice)
    
    // Add customer information for backward compatibility
    transformedInvoice.customer = {
      id: invoice.user.id,
      first_name: invoice.user.firstName,
      last_name: invoice.user.lastName,
      email: invoice.user.email,
      company: invoice.user.company
    }
    
    return transformedInvoice
  } catch (error) {
    console.error('Error getting invoice by ID:', error)
    return null
  }
}

export async function getInvoiceByInvoiceId(invoiceId: string): Promise<Invoice | null> {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { invoiceId },
      include: {
        lineItems: true,
        order: {
          include: {
            vehicle: true, // Include the specific vehicle for this order
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        },
        user: true
      }
    })
    
    if (!invoice) return null
    
    const transformedInvoice = transformInvoice(invoice)
    
    // Add customer information for backward compatibility
    transformedInvoice.customer = {
      id: invoice.user.id,
      first_name: invoice.user.firstName,
      last_name: invoice.user.lastName,
      email: invoice.user.email,
      company: invoice.user.company
    }
    
    return transformedInvoice
  } catch (error) {
    console.error('Error getting invoice by invoice ID:', error)
    return null
  }
}

export async function updateInvoiceStatus(
  id: number, 
  status: 'unpaid' | 'paid' | 'overdue' | 'processing' | 'cancelled',
  paymentData?: { 
    payment_method?: string
    payment_reference?: string
    paid_date?: string
  }
): Promise<Invoice | null> {
  try {
    const updateData: Prisma.InvoiceUpdateInput = {
      status: status.toUpperCase() as any
    }
    
    // Add payment data if provided
    if (paymentData) {
      if (paymentData.payment_method) {
        updateData.paymentMethod = paymentData.payment_method
      }
      if (paymentData.payment_reference) {
        updateData.paymentReference = paymentData.payment_reference
      }
      if (paymentData.paid_date) {
        updateData.paidDate = new Date(paymentData.paid_date)
      } else if (status === 'paid') {
        updateData.paidDate = new Date()
      }
    }
    
    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: updateData
    })

    // Create notification for invoice status change
    try {
      const invoiceForNotification = await getInvoiceById(id)
      if (invoiceForNotification) {
        const { createPaymentNotification, createReminderNotification } = await import('./notifications')
        
        const statusMessages = {
          'paid': `Payment for invoice ${invoiceForNotification.invoiceId} has been received and processed`,
          'processing': `Payment for invoice ${invoiceForNotification.invoiceId} is being processed`,
          'overdue': `Invoice ${invoiceForNotification.invoiceId} is now overdue. Please make payment as soon as possible`,
          'cancelled': `Invoice ${invoiceForNotification.invoiceId} has been cancelled`
        }
        
        const isImportant = ['paid', 'overdue'].includes(status.toLowerCase())
        
        if (status.toLowerCase() === 'paid') {
          await createPaymentNotification(
            invoiceForNotification.userId,
            invoiceForNotification.orderId?.toString() || '',
            invoiceForNotification.invoiceId,
            'Payment Received',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages],
            isImportant
          )
        } else if (status.toLowerCase() === 'overdue') {
          await createReminderNotification(
            invoiceForNotification.userId,
            'Payment Overdue',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages],
            undefined,
            invoiceForNotification.invoiceId,
            isImportant
          )
        } else {
          // For other status changes, create a system notification
          const { createSystemNotification } = await import('./notifications')
          await createSystemNotification(
            invoiceForNotification.userId,
            'Invoice Update',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages] || 
            `Invoice ${invoiceForNotification.invoiceId} status has been updated to ${status}`,
            `/invoices/${invoiceForNotification.invoiceId}`,
            isImportant
          )
        }
        
        console.log(`✅ Notification created for invoice ${invoiceForNotification.invoiceId} status: ${status}`)
      }
    } catch (notifError) {
      console.error('Error creating invoice status notification:', notifError)
    }
    
    return await getInvoiceById(id)
  } catch (error) {
    console.error('Error updating invoice status:', error)
    return null
  }
}

export async function getInvoiceSummary(userId: number) {
  try {
    // Get all user IDs in the organization
    const organizationUserIds = await getOrganizationUserIds(userId)
    
    const [
      totalInvoices,
      unpaidInvoices,
      paidInvoices,
      overdueInvoices,
      processingInvoices,
      totalAmountResult,
      unpaidAmountResult
    ] = await Promise.all([
      prisma.invoice.count({
        where: { userId: { in: organizationUserIds } }
      }),
      prisma.invoice.count({
        where: { userId: { in: organizationUserIds }, status: 'UNPAID' }
      }),
      prisma.invoice.count({
        where: { userId: { in: organizationUserIds }, status: 'PAID' }
      }),
      prisma.invoice.count({
        where: { userId: { in: organizationUserIds }, status: 'OVERDUE' }
      }),
      prisma.invoice.count({
        where: { userId: { in: organizationUserIds }, status: 'PROCESSING' }
      }),
      prisma.invoice.aggregate({
        where: { userId: { in: organizationUserIds } },
        _sum: {
          totalAmount: true
        }
      }),
      prisma.invoice.aggregate({
        where: { 
          userId: { in: organizationUserIds },
          status: {
            in: ['UNPAID', 'OVERDUE']
          }
        },
        _sum: {
          totalAmount: true
        }
      })
    ])
    
    return {
      total_invoices: totalInvoices,
      unpaid_invoices: unpaidInvoices,
      paid_invoices: paidInvoices,
      overdue_invoices: overdueInvoices,
      processing_invoices: processingInvoices,
      total_amount: totalAmountResult._sum.totalAmount || 0,
      unpaid_amount: unpaidAmountResult._sum.totalAmount || 0
    }
  } catch (error) {
    console.error('Error getting invoice summary:', error)
    return {
      total_invoices: 0,
      unpaid_invoices: 0,
      paid_invoices: 0,
      overdue_invoices: 0,
      processing_invoices: 0,
      total_amount: 0,
      unpaid_amount: 0
    }
  }
}

// Helper function to automatically create invoice when order is delivered
export async function createInvoiceForOrder(orderId: number): Promise<Invoice | null> {
  try {
    // Get the order with quote and vehicle information
    const order = await prisma.order.findUnique({
      where: { id: orderId },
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
    
    if (!order || !order.quote) {
      console.error('Order or quote not found for invoice creation')
      return null
    }
    
    // Check if invoice already exists for this order (excluding cancelled ones)
    const existingInvoice = await prisma.invoice.findFirst({
      where: { 
        orderId,
        status: { not: 'CANCELLED' }
      }
    })
    
    if (existingInvoice) {
      // cancel the existing invoice
      await prisma.invoice.update({
        where: { id: existingInvoice.id },
        data: { status: 'CANCELLED' }
      })
      console.log('Invoice already exists for order:', orderId)
      console.log('Cancelling existing invoice:', existingInvoice.id)
      // return await getInvoiceById(existingInvoice.id)
    }
    
    // Calculate amounts - prioritize order.customerPrice over quote prices
    let subtotal = 0
    const vehicleSpecific = order.vehicle || order.quote.vehicles?.[0] // Get the specific vehicle or fallback
    
    if (order.customerPrice) {
      // Use the latest customer price from the order (highest priority)
      subtotal = Number(order.customerPrice)
    } else if (order.quote.totalPrice && order.quote.vehicles && order.quote.vehicles.length > 0) {
      // Calculate per-vehicle price based on total quote price
      const pricePerVehicle = Number(order.quote.totalPrice) / order.quote.vehicles.length
      subtotal = pricePerVehicle
    } else if (order.quote.pricePerVehicle) {
      // Use per-vehicle price if available
      subtotal = Number(order.quote.pricePerVehicle)
    } else {
      console.warn('No pricing information available for order:', orderId)
      subtotal = 1000 // Default fallback price
    }
    
    // Get tax rates based on delivery address
    const deliveryAddress = {
      province: order.quote.deliveryState,
      country: 'Canada' // Default to Canada, could be enhanced to parse from deliveryAddress
    }

    console.log('Delivery address:', deliveryAddress);

    const taxRates = await getTaxRates(deliveryAddress)
    console.log('Tax rates:', taxRates);
    const gstAmount = (subtotal * taxRates.gstRate) / 100
    const qstAmount = (subtotal * taxRates.qstRate) / 100
    const hstAmount = (subtotal * taxRates.hstRate) / 100
    const pstAmount = (subtotal * taxRates.pstRate) / 100
    console.log('GST amount:', gstAmount);
    console.log('QST amount:', qstAmount);
    console.log('HST amount:', hstAmount);
    console.log('PST amount:', pstAmount);
    const totalTaxAmount = gstAmount + qstAmount + hstAmount + pstAmount
    const totalAmount = subtotal + totalTaxAmount
    
    // Create line items based on the specific vehicle for this order
    const lineItems = []
    
    if (vehicleSpecific) {
      lineItems.push({
        description: 'Vehicle Transport Service',
        details: `${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model} - ${vehicleSpecific.transportType} Transport${vehicleSpecific.vin ? ` (VIN: ${vehicleSpecific.vin})` : ''}`,
        quantity: 1,
        unit_price: subtotal,
        total_price: subtotal
      })
    } else {
      lineItems.push({
        description: 'Vehicle Transport Service',
        details: `Transport from ${order.quote.pickupCity}, ${order.quote.pickupState} to ${order.quote.deliveryCity}, ${order.quote.deliveryState}`,
        quantity: 1,
        unit_price: subtotal,
        total_price: subtotal
      })
    }
    
    console.log(`Creating invoice for order ${order.orderId} with vehicle-specific pricing: $${subtotal}`)
    
    // Create the invoice
    const invoiceData: CreateInvoiceData = {
      order_id: orderId,
      user_id: order.userId,
      subtotal,
      tax_rate: taxRates.gstRate + taxRates.qstRate + taxRates.hstRate + taxRates.pstRate, // Combined for legacy compatibility
      tax_amount: totalTaxAmount,
      gst_rate: taxRates.gstRate,
      gst_amount: gstAmount,
      qst_rate: taxRates.qstRate,
      qst_amount: qstAmount,
      hst_rate: taxRates.hstRate,
      hst_amount: hstAmount,
      pst_rate: taxRates.pstRate,
      pst_amount: pstAmount,
      total_amount: totalAmount,
      terms: 'Payment is due within 30 days of invoice date. Late payments may incur additional fees. All services are subject to our Terms of Service. Insurance coverage: $100,000 per vehicle.',
      notes: `Invoice automatically generated for completed order ${order.orderId}${vehicleSpecific ? ` - ${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model}` : ''}`,
      // Default From address information
      from_company_name: 'Central Fleet Transport',
      from_street_address: '456 Transport Way',
      from_city: 'Montreal',
      from_province: 'QC',
      from_postal_code: 'H3B 2Y7',
      from_country: 'Canada',
      from_phone: '(514) 556-3597',
      from_email: 'billing@centralfleet.ca',
      from_tax_id: '123456789 RT0001',
      zoho_tax_id: taxRates.zohoTaxId,
      line_items: lineItems
    }

    console.log('Invoice data:', invoiceData);
    
    return await createInvoice(invoiceData)
  } catch (error) {
    console.error('Error creating invoice for order:', error)
    return null
  }
}

// Helper function to transform Prisma invoice to legacy format
function transformInvoice(invoice: any): Invoice {
  return {
    ...invoice,
    invoice_id: invoice.invoiceId,
    order_id: invoice.orderId,
    user_id: invoice.userId,
    status: invoice.status.toLowerCase(),
    issue_date: invoice.issueDate.toISOString(),
    due_date: invoice.dueDate.toISOString(),
    paid_date: invoice.paidDate?.toISOString(),
    subtotal: invoice.subtotal.toNumber(),
    tax_rate: invoice.taxRate.toNumber(),
    tax_amount: invoice.taxAmount.toNumber(),
    gst_rate: invoice.gstRate?.toNumber(),
    gst_amount: invoice.gstAmount?.toNumber(),
    qst_rate: invoice.qstRate?.toNumber(),
    qst_amount: invoice.qstAmount?.toNumber(),
    hst_rate: invoice.hstRate?.toNumber(),
    hst_amount: invoice.hstAmount?.toNumber(),
    pst_rate: invoice.pstRate?.toNumber(),
    pst_amount: invoice.pstAmount?.toNumber(),
    total_amount: invoice.totalAmount.toNumber(),
    payment_method: invoice.paymentMethod,
    payment_reference: invoice.paymentReference,
    created_at: invoice.createdAt.toISOString(),
    updated_at: invoice.updatedAt.toISOString(),
    lineItems: invoice.lineItems?.map(transformInvoiceLineItem),
    order: invoice.order ? {
      ...invoice.order,
      order_id: invoice.order.orderId,
      quote_id: invoice.order.quoteId,
      user_id: invoice.order.userId,
      vehicle_id: invoice.order.vehicleId,
      status: invoice.order.status.toLowerCase(),
      created_at: invoice.order.createdAt.toISOString(),
      updated_at: invoice.order.updatedAt.toISOString(),
      vehicle: invoice.order.vehicle ? {
        ...invoice.order.vehicle,
        condition: invoice.order.vehicle.condition.toLowerCase(),
        transportType: invoice.order.vehicle.transportType.toLowerCase()
      } : undefined
    } : undefined
  }
}

// Section-specific update functions for invoice editing

export async function updateInvoiceDetails(
  id: number,
  updateData: {
    issue_date?: string
    due_date?: string
    subtotal?: number
    tax_rate?: number
    tax_amount?: number
    gst_rate?: number
    gst_amount?: number
    qst_rate?: number
    qst_amount?: number
    hst_rate?: number
    hst_amount?: number
    pst_rate?: number
    pst_amount?: number
    total_amount?: number
    terms?: string
    notes?: string
    from_company_name?: string
    from_street_address?: string
    from_city?: string
    from_province?: string
    from_postal_code?: string
    from_country?: string
    from_phone?: string
    from_email?: string
    from_tax_id?: string
  }
): Promise<Invoice | null> {
  try {
    const data: Prisma.InvoiceUpdateInput = {}
    
    if (updateData.issue_date) {
      data.issueDate = new Date(updateData.issue_date)
    }
    if (updateData.due_date) {
      data.dueDate = new Date(updateData.due_date)
    }
    if (updateData.subtotal !== undefined) {
      data.subtotal = updateData.subtotal
    }
    if (updateData.tax_rate !== undefined) {
      data.taxRate = updateData.tax_rate
    }
    if (updateData.tax_amount !== undefined) {
      data.taxAmount = updateData.tax_amount
    }
    if (updateData.gst_rate !== undefined) {
      data.gstRate = updateData.gst_rate
    }
    if (updateData.gst_amount !== undefined) {
      data.gstAmount = updateData.gst_amount
    }
    if (updateData.qst_rate !== undefined) {
      data.qstRate = updateData.qst_rate
    }
    if (updateData.qst_amount !== undefined) {
      data.qstAmount = updateData.qst_amount
    }
    if (updateData.hst_rate !== undefined) {
      data.hstRate = updateData.hst_rate
    }
    if (updateData.hst_amount !== undefined) {
      data.hstAmount = updateData.hst_amount
    }
    if (updateData.pst_rate !== undefined) {
      data.pstRate = updateData.pst_rate
    }
    if (updateData.pst_amount !== undefined) {
      data.pstAmount = updateData.pst_amount
    }
    if (updateData.total_amount !== undefined) {
      data.totalAmount = updateData.total_amount
    }
    if (updateData.terms !== undefined) {
      data.terms = updateData.terms
    }
    if (updateData.notes !== undefined) {
      data.notes = updateData.notes
    }
    if (updateData.from_company_name !== undefined) {
      data.fromCompanyName = updateData.from_company_name
    }
    if (updateData.from_street_address !== undefined) {
      data.fromStreetAddress = updateData.from_street_address
    }
    if (updateData.from_city !== undefined) {
      data.fromCity = updateData.from_city
    }
    if (updateData.from_province !== undefined) {
      data.fromProvince = updateData.from_province
    }
    if (updateData.from_postal_code !== undefined) {
      data.fromPostalCode = updateData.from_postal_code
    }
    if (updateData.from_country !== undefined) {
      data.fromCountry = updateData.from_country
    }
    if (updateData.from_phone !== undefined) {
      data.fromPhone = updateData.from_phone
    }
    if (updateData.from_email !== undefined) {
      data.fromEmail = updateData.from_email
    }
    if (updateData.from_tax_id !== undefined) {
      data.fromTaxId = updateData.from_tax_id
    }

    await prisma.invoice.update({
      where: { id },
      data
    })

    return await getInvoiceById(id)
  } catch (error) {
    console.error('Error updating invoice details:', error)
    return null
  }
}

export async function updateCustomerInfo(
  invoiceId: number,
  customerData: {
    first_name?: string
    last_name?: string
    email?: string
    company?: string
    phone?: string
  }
): Promise<Invoice | null> {
  try {
    // Get invoice to find the associated user
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { user: true }
    })

    if (!invoice) {
      console.error('Invoice not found for customer update')
      return null
    }

    // Update user information
    const userData: Prisma.UserUpdateInput = {}
    
    if (customerData.first_name !== undefined) {
      userData.firstName = customerData.first_name
    }
    if (customerData.last_name !== undefined) {
      userData.lastName = customerData.last_name
    }
    if (customerData.email !== undefined) {
      userData.email = customerData.email
    }
    if (customerData.company !== undefined) {
      userData.company = customerData.company
    }
    if (customerData.phone !== undefined) {
      userData.phone = customerData.phone
    }

    await prisma.user.update({
      where: { id: invoice.userId },
      data: userData
    })

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating customer information:', error)
    return null
  }
}

export async function updateInvoiceLineItems(
  invoiceId: number,
  lineItems: Array<{
    id?: number
    description: string
    details?: string
    quantity: number
    unit_price: number
    total_price: number
  }>
): Promise<Invoice | null> {
  try {
    await prisma.$transaction(async (tx) => {
      // Delete existing line items
      await tx.invoiceLineItem.deleteMany({
        where: { invoiceId }
      })

      // Create new line items
      for (const item of lineItems) {
        await tx.invoiceLineItem.create({
          data: {
            invoiceId,
            description: item.description,
            details: item.details,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            totalPrice: item.total_price
          }
        })
      }
    })

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating invoice line items:', error)
    return null
  }
}

export async function updateInvoiceTermsOnly(
  invoiceId: number,
  terms: string[]
): Promise<Invoice | null> {
  try {
    // Convert array of terms to a single string
    const termsString = terms.join('. ')

    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { terms: termsString }
    })

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating invoice terms:', error)
    return null
  }
}

// Helper function to transform Prisma invoice line item to legacy format
function transformInvoiceLineItem(lineItem: any): InvoiceLineItem {
  return {
    ...lineItem,
    invoice_id: lineItem.invoiceId,
    unit_price: lineItem.unitPrice.toNumber(),
    total_price: lineItem.totalPrice.toNumber(),
    created_at: lineItem.createdAt.toISOString()
  }
}


