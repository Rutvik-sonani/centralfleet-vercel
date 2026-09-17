import { prisma, setMiddlewareBypass } from '../prisma'
import { Prisma } from '@prisma/client'
import { OrderStatus } from '@prisma/client'
import { Order } from '../orders'
import { logStatusChange, createOrderNote } from './order-notes'
import { getRelatedOrganizationIds } from './organization-ids'

/** Valid OrderStatus enum values for filtering (matches Prisma schema) */
const VALID_ORDER_STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']

function toValidOrderStatus(value: string | undefined): OrderStatus | undefined {
  if (!value || value === 'all') return undefined
  const upper = value.toUpperCase().replace(/-/g, '_')
  return VALID_ORDER_STATUSES.includes(upper as OrderStatus) ? (upper as OrderStatus) : undefined
}

function pushAndFilter(where: Prisma.OrderWhereInput, clause: Prisma.OrderWhereInput) {
  if (!where.AND) {
    where.AND = [clause]
    return
  }
  if (Array.isArray(where.AND)) {
    where.AND.push(clause)
    return
  }
  where.AND = [where.AND, clause]
}

/**
 * Filter orders for one organization.
 * Duplicate org rows can share the same company name (different primary users).
 * Treat those as one company, but never treat organizationId as a userId.
 */
async function getOrganizationOrderFilter(organizationId: number): Promise<Prisma.OrderWhereInput> {
  const [organization, memberships] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, primaryUserId: true },
    }),
    prisma.organizationMembership.findMany({
      where: { organizationId },
      select: { userId: true },
    }),
  ])

  const memberUserIds = Array.from(
    new Set(
      [
        ...memberships.map((m) => m.userId),
        ...(organization?.primaryUserId ? [organization.primaryUserId] : []),
      ].filter((id): id is number => typeof id === 'number')
    )
  )

  const organizationIds = await getRelatedOrganizationIds(organizationId)

  return {
    OR: [
      { organizationId: { in: organizationIds } },
      ...(memberUserIds.length > 0
        ? [{ AND: [{ organizationId: null }, { userId: { in: memberUserIds } }] }]
        : []),
    ],
  }
}

async function sendInvoiceEmailWithAttachment(invoiceDbId: number): Promise<void> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceDbId },
    include: {
      order: {
        include: {
          user: true,
          quote: true,
          vehicle: true
        }
      }
    }
  })

  if (!invoice?.order?.user?.email) {
    console.log(`[ORDER DISPATCH] Skipping invoice email for invoice ${invoiceDbId}: missing customer email`)
    return
  }

  const { generateInvoicePDFBuffer } = await import('../pdf-react')
  const { emailQueueService } = await import('../services/email-queue-service')

  const pdfData = {
    id: invoice.invoiceId,
    number: invoice.invoiceId,
    status: invoice.status || 'PENDING',
    statusLabel: invoice.status || 'Pending',
    issueDate: invoice.createdAt.toLocaleDateString(),
    dueDate: invoice.dueDate ? invoice.dueDate.toLocaleDateString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    subtotal: Number(invoice.subtotal) || 0,
    tax: Number(invoice.taxAmount) || 0,
    taxRate: Number(invoice.taxRate) || 0,
    amount: Number(invoice.totalAmount) || 0,
    customer: {
      name: `${invoice.order.user.firstName || ''} ${invoice.order.user.lastName || ''}`.trim() || invoice.order.user.email || 'Customer',
      company: invoice.order.user.company || '',
      phone: invoice.order.user.phone || '',
      email: invoice.order.user.email || '',
      billingAddress: {
        street: invoice.order.user.address || '',
        city: '',
        province: '',
        postalCode: ''
      }
    },
    company: {
      name: 'Central Fleet',
      address: {
        street: '123 Business St',
        city: 'Toronto',
        province: 'ON',
        postalCode: 'M5V 3A8'
      },
      phone: '(514) 556-3597',
      email: 'billing@centralfleet.com',
      taxId: '123456789'
    },
    lineItems: [{
      description: 'Vehicle Transport Service',
      details: `${invoice.order.vehicle?.year || ''} ${invoice.order.vehicle?.make || ''} ${invoice.order.vehicle?.model || ''}`.trim(),
      quantity: 1,
      unitPrice: Number(invoice.subtotal) || 0,
      total: Number(invoice.subtotal) || 0
    }],
    pickupLocation: invoice.order.quote ? {
      address: invoice.order.quote.pickupAddress || '',
      city: invoice.order.quote.pickupCity || '',
      state: invoice.order.quote.pickupState || '',
      zip: invoice.order.quote.pickupZip || ''
    } : undefined,
    deliveryLocation: invoice.order.quote ? {
      address: invoice.order.quote.deliveryAddress || '',
      city: invoice.order.quote.deliveryCity || '',
      state: invoice.order.quote.deliveryState || '',
      zip: invoice.order.quote.deliveryZip || ''
    } : undefined,
    vehicles: invoice.order.vehicle ? [{
      id: invoice.order.vehicle.id,
      year: invoice.order.vehicle.year?.toString() || '',
      make: invoice.order.vehicle.make || '',
      model: invoice.order.vehicle.model || '',
      vin: invoice.order.vehicle.vin || ''
    }] : null,
    order: {
      id: invoice.order.orderId || '',
      status: invoice.order.status || '',
      vehicle: `${invoice.order.vehicle?.year || ''} ${invoice.order.vehicle?.make || ''} ${invoice.order.vehicle?.model || ''}`.trim(),
      route: `${invoice.order.quote?.pickupAddress || ''} to ${invoice.order.quote?.deliveryAddress || ''}`.trim(),
      vehicleId: invoice.order.vehicle?.id
    },
    gstRate: invoice.gstRate ? Number(invoice.gstRate) : 0,
    gstAmount: invoice.gstAmount ? Number(invoice.gstAmount) : 0,
    qstRate: invoice.qstRate ? Number(invoice.qstRate) : 0,
    qstAmount: invoice.qstAmount ? Number(invoice.qstAmount) : 0,
    hstRate: invoice.hstRate ? Number(invoice.hstRate) : 0,
    hstAmount: invoice.hstAmount ? Number(invoice.hstAmount) : 0,
    pstRate: invoice.pstRate ? Number(invoice.pstRate) : 0,
    pstAmount: invoice.pstAmount ? Number(invoice.pstAmount) : 0
  }

  let pdfBuffer: Buffer | null = null
  try {
    pdfBuffer = await generateInvoicePDFBuffer(pdfData)
    console.log(`[ORDER DISPATCH] Invoice PDF generated for ${invoice.invoiceId} (${pdfBuffer.length} bytes)`)
  } catch (pdfError) {
    console.error(`[ORDER DISPATCH] Failed to generate invoice PDF for ${invoice.invoiceId}:`, pdfError)
  }

  const customerName = `${invoice.order.user.firstName || ''} ${invoice.order.user.lastName || ''}`.trim() || 'Customer'
  const amountText = Number(invoice.totalAmount || 0).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' })
  const vehicleDetails = `${invoice.order.vehicle?.year || ''} ${invoice.order.vehicle?.make || ''} ${invoice.order.vehicle?.model || ''}`.trim() || 'Vehicle'

  const emailResult = await emailQueueService.queueEmail({
    recipientEmail: [invoice.order.user.email],
    templateType: 'invoice_sent',
    relatedEntityType: 'invoice',
    relatedEntityId: invoice.invoiceId,
    templateData: {
      customerName,
      orderId: invoice.order.orderId || invoice.orderId?.toString() || 'N/A',
      vehicleDetails,
      pickupAddress: invoice.order.quote ? `${invoice.order.quote.pickupAddress || ''}, ${invoice.order.quote.pickupCity || ''}, ${invoice.order.quote.pickupState || ''}`.replace(/^,\s*|,\s*$/g, '') : 'Pickup Location',
      deliveryAddress: invoice.order.quote ? `${invoice.order.quote.deliveryAddress || ''}, ${invoice.order.quote.deliveryCity || ''}, ${invoice.order.quote.deliveryState || ''}`.replace(/^,\s*|,\s*$/g, '') : 'Delivery Location',
      amount: amountText,
      invoiceLink: `${process.env.NEXT_PUBLIC_BASE_URL}/invoices/${invoice.invoiceId}`,
      invoiceId: invoice.invoiceId,
      totalAmount: Number(invoice.totalAmount || 0),
      pdfBuffer: pdfBuffer || undefined
    }
  })

  if (!emailResult.success) {
    throw new Error(emailResult.error || 'Failed to send invoice email')
  }

  if (emailResult.skipped) {
    console.log(`[ORDER DISPATCH] Invoice email skipped for ${invoice.invoiceId}: ${emailResult.reason || 'deduplicated'}`)
    return
  }

  try {
    await prisma.invoiceNote.create({
      data: {
        invoiceId: invoice.id,
        content: `Invoice email sent automatically on dispatch to ${invoice.order.user.email}`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'email_sent',
        isInternal: true
      }
    })
  } catch (noteError) {
    console.error('[ORDER DISPATCH] Failed to log invoice email note:', noteError)
  }
}

export interface AdminOrderFilters {
  status?: string
  user_id?: number
  organization_id?: number
  quote_id?: string
  customer?: string
  date_range?: {
    start: string
    end: string
  }
  search?: string
  sort_by?: 'created_at' | 'updated_at' | 'order_id' | 'status'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
  // Advanced filter parameters
  carrier_name?: string
  route?: string
  from_location?: string
  to_location?: string
  min_price?: number
  max_price?: number
  min_margin?: number
  max_margin?: number
  date_from?: string
  date_to?: string
}

export interface OrderStats {
  total_orders: number
  pending_orders: number
  confirmed_orders: number
  in_transit_orders: number
  delivered_orders: number
  cancelled_orders: number
  active_orders: number
  delivered_today: number
  orders_this_month: number
  on_time_rate: number | null
}

export async function getAllOrders(filters: AdminOrderFilters = {}): Promise<{
  orders: Order[]
  total: number
}> {
  try {
    // Build where clause
    const whereClause: Prisma.OrderWhereInput = {
      deletedAt: null
    }
    
    const statusFilter = toValidOrderStatus(filters.status)
    if (statusFilter) {
      whereClause.status = statusFilter
    }
    
    if (filters.user_id) {
      whereClause.userId = filters.user_id
    }
    
    if (filters.organization_id) {
      pushAndFilter(whereClause, await getOrganizationOrderFilter(filters.organization_id))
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
    
    if (filters.customer) {
      whereClause.user = {
        OR: [
          { firstName: { contains: filters.customer, mode: 'insensitive' } },
          { lastName: { contains: filters.customer, mode: 'insensitive' } },
          { company: { contains: filters.customer, mode: 'insensitive' } },
          { email: { contains: filters.customer, mode: 'insensitive' } }
        ]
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

    // Advanced filter parameters
    if (filters.carrier_name) {
      const carriers = filters.carrier_name.split(',').map(c => c.trim())
      whereClause.carrierName = {
        in: carriers
      }
    }

    // Route filtering
    if (filters.route) {
      // Handle complete route format "From → To"
      const routeParts = filters.route.split(' → ')
      const fromLocation = routeParts[0]?.trim()
      const toLocation = routeParts[1]?.trim()
      
      whereClause.quote = {
        AND: [
          { pickupCity: { contains: fromLocation, mode: 'insensitive' } },
          { deliveryCity: { contains: toLocation, mode: 'insensitive' } }
        ]
      }
    } else if (filters.from_location || filters.to_location) {
      // Handle individual location filters
      const locationFilters: any[] = []
      if (filters.from_location) {
        locationFilters.push({ pickupCity: { contains: filters.from_location, mode: 'insensitive' } })
      }
      if (filters.to_location) {
        locationFilters.push({ deliveryCity: { contains: filters.to_location, mode: 'insensitive' } })
      }
      
      whereClause.quote = {
        AND: locationFilters
      }
    }

    // Price range filtering
    if (filters.min_price !== undefined || filters.max_price !== undefined) {
      whereClause.customerPrice = {}
      if (filters.min_price !== undefined) {
        whereClause.customerPrice.gte = filters.min_price
      }
      if (filters.max_price !== undefined) {
        whereClause.customerPrice.lte = filters.max_price
      }
    }

    // Margin range filtering
    if (filters.min_margin !== undefined || filters.max_margin !== undefined) {
      whereClause.marginPercentage = {}
      if (filters.min_margin !== undefined) {
        whereClause.marginPercentage.gte = filters.min_margin
      }
      if (filters.max_margin !== undefined) {
        whereClause.marginPercentage.lte = filters.max_margin
      }
    }


    // Date range filtering (alternative to date_range)
    if (filters.date_from || filters.date_to) {
      const dateFilters: any = {}
      if (filters.date_from) {
        dateFilters.gte = new Date(filters.date_from)
      }
      if (filters.date_to) {
        dateFilters.lte = new Date(filters.date_to)
      }
      whereClause.createdAt = dateFilters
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
        invoices: {
          where: {
            deletedAt: null
          }
        } // Include active invoices for this order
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

function isOnTimeDelivery(actual: Date, estimated: Date): boolean {
  const actualDay = new Date(actual.getFullYear(), actual.getMonth(), actual.getDate()).getTime()
  const estimatedDay = new Date(estimated.getFullYear(), estimated.getMonth(), estimated.getDate()).getTime()
  return actualDay <= estimatedDay
}

export async function getOrderStats(filters?: {
  quote_id?: string
  status?: string
  search?: string
  user_id?: number
  organization_id?: number
  customer?: string
}): Promise<OrderStats> {
  try {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfTomorrow = new Date(startOfToday)
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1)
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    // Summary cards and status tabs should stay global — do not apply the
    // currently selected status tab, or those counts collapse to one status.
    const whereClause: Prisma.OrderWhereInput = {
      deletedAt: null
    }
    
    if (filters?.quote_id) {
      whereClause.quote = {
        quoteId: filters.quote_id
      }
    }
    
    if (filters?.user_id) {
      whereClause.userId = filters.user_id
    }
    
    if (filters?.organization_id) {
      pushAndFilter(whereClause, await getOrganizationOrderFilter(filters.organization_id))
    }
    
    if (filters?.customer) {
      whereClause.user = {
        OR: [
          { firstName: { contains: filters.customer, mode: 'insensitive' } },
          { lastName: { contains: filters.customer, mode: 'insensitive' } },
          { company: { contains: filters.customer, mode: 'insensitive' } },
          { email: { contains: filters.customer, mode: 'insensitive' } }
        ]
      }
    }
    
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

    const deliveredTodayWhere: Prisma.OrderWhereInput = {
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

    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      inTransitOrders,
      deliveredOrders,
      cancelledOrders,
      ordersThisMonth,
      deliveredToday,
      deliveredForOnTime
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
          createdAt: { gte: startOfThisMonth }
        }
      }),
      prisma.order.count({ where: deliveredTodayWhere }),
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

    const onTimeDeliveries = deliveredForOnTime.filter((order) => {
      if (!order.actualDeliveryDate || !order.estimatedDeliveryDate) return false
      return isOnTimeDelivery(order.actualDeliveryDate, order.estimatedDeliveryDate)
    }).length
    const onTimeRate = deliveredForOnTime.length > 0
      ? Math.round((onTimeDeliveries / deliveredForOnTime.length) * 100)
      : null

    return {
      total_orders: totalOrders,
      pending_orders: pendingOrders,
      confirmed_orders: confirmedOrders,
      in_transit_orders: inTransitOrders,
      delivered_orders: deliveredOrders,
      cancelled_orders: cancelledOrders,
      active_orders: pendingOrders + confirmedOrders + inTransitOrders,
      delivered_today: deliveredToday,
      orders_this_month: ordersThisMonth,
      on_time_rate: onTimeRate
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
      active_orders: 0,
      delivered_today: 0,
      orders_this_month: 0,
      on_time_rate: null
    }
  }
}

async function resolveOrganizationIdForUser(userId: number): Promise<number | null> {
  const primaryOrg = await prisma.organization.findFirst({
    where: { primaryUserId: userId },
    select: { id: true }
  })
  if (primaryOrg?.id) return primaryOrg.id

  const membership = await prisma.organizationMembership.findFirst({
    where: { userId },
    select: { organizationId: true }
  })
  return membership?.organizationId ?? null
}

type CustomerUserLabel = {
  id: number
  firstName: string | null
  lastName: string | null
  company: string | null
  email: string | null
}

function formatCustomerUserLabel(user: CustomerUserLabel, fallbackId: number): string {
  return (
    `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
    user.company ||
    user.email ||
    `User #${fallbackId}`
  )
}

async function applyQuoteCustomerReassignment(
  quoteNumericId: number,
  newUserId: number
): Promise<{
  quoteId: string
  oldUserId: number
  oldUserLabel: string
  newUserLabel: string
  organizationId: number
  relatedOrderIds: number[]
  ordersUpdated: number
  invoicesUpdated: number
  draftInvoicesUpdated: number
} | 'unchanged' | null> {
  const currentQuote = await prisma.quote.findFirst({
    where: { id: quoteNumericId, deletedAt: null },
    include: {
      user: {
        select: { id: true, firstName: true, lastName: true, company: true, email: true }
      }
    }
  })

  if (!currentQuote) {
    console.error('Quote not found for customer change')
    return null
  }

  if (currentQuote.userId === newUserId) {
    return 'unchanged'
  }

  const newUser = await prisma.user.findFirst({
    where: { id: newUserId, deletedAt: null, role: 'CUSTOMER' },
    select: { id: true, firstName: true, lastName: true, company: true, email: true }
  })
  if (!newUser) {
    console.error('Target customer user not found for customer change')
    return null
  }

  const organizationId = await resolveOrganizationIdForUser(newUserId)
  if (!organizationId) {
    console.error('No organization found for target customer user')
    return null
  }

  const membership = await prisma.organizationMembership.findFirst({
    where: { organizationId, userId: newUserId },
    select: { userId: true }
  })
  const isPrimaryUser = await prisma.organization.findFirst({
    where: { id: organizationId, primaryUserId: newUserId },
    select: { id: true }
  })
  if (!membership && !isPrimaryUser) {
    console.error('Target user is not a member of the resolved organization')
    return null
  }

  const oldUserLabel = currentQuote.user
    ? formatCustomerUserLabel(currentQuote.user, currentQuote.userId)
    : `User #${currentQuote.userId}`
  const newUserLabel = formatCustomerUserLabel(newUser, newUserId)

  const updateCounts = await prisma.$transaction(async (tx) => {
    await tx.quote.update({
      where: { id: quoteNumericId },
      data: { userId: newUserId, organizationId }
    })

    const ordersUpdate = await tx.order.updateMany({
      where: { quoteId: quoteNumericId, deletedAt: null },
      data: { userId: newUserId, organizationId }
    })

    const relatedOrders = await tx.order.findMany({
      where: { quoteId: quoteNumericId, deletedAt: null },
      select: { id: true }
    })
    const orderIds = relatedOrders.map((o) => o.id)

    const invoicesUpdate =
      orderIds.length > 0
        ? await tx.invoice.updateMany({
            where: { orderId: { in: orderIds }, deletedAt: null },
            data: { userId: newUserId, organizationId }
          })
        : { count: 0 }

    const draftInvoicesUpdate =
      orderIds.length > 0
        ? await tx.draftInvoice.updateMany({
            where: { orderId: { in: orderIds } },
            data: { userId: newUserId, organizationId }
          })
        : { count: 0 }

    return {
      relatedOrderIds: orderIds,
      ordersUpdated: ordersUpdate.count,
      invoicesUpdated: invoicesUpdate.count,
      draftInvoicesUpdated: draftInvoicesUpdate.count
    }
  })

  return {
    quoteId: currentQuote.quoteId,
    oldUserId: currentQuote.userId,
    oldUserLabel,
    newUserLabel,
    organizationId,
    ...updateCounts
  }
}

async function writeCustomerChangeNotes(params: {
  quoteNumericId: number
  quoteId: string
  relatedOrderIds: number[]
  noteOrderId?: number
  oldUserLabel: string
  newUserLabel: string
  organizationId: number
  newUserId: number
  ordersUpdated: number
  invoicesUpdated: number
  draftInvoicesUpdated: number
  actorId?: number
  actorName?: string
}) {
  const authorName = params.actorName || 'Admin'
  const content = `Customer reassigned from ${params.oldUserLabel} to ${params.newUserLabel} (organization #${params.organizationId}, contact #${params.newUserId}). Updated quote ${params.quoteId}, ${params.ordersUpdated} order(s), ${params.invoicesUpdated} invoice(s), and ${params.draftInvoicesUpdated} draft invoice(s).`

  try {
    await prisma.quoteNote.create({
      data: {
        quoteId: params.quoteNumericId,
        content,
        type: 'SYSTEM_UPDATE',
        authorId: params.actorId,
        authorName,
        activityType: 'CUSTOMER_CHANGE',
        oldValue: params.oldUserLabel.slice(0, 255),
        newValue: params.newUserLabel.slice(0, 255),
        isInternal: true
      }
    })
  } catch (error) {
    console.warn('Failed to write quote note for customer change:', error)
  }

  const orderIdsToNote = params.noteOrderId
    ? [params.noteOrderId]
    : params.relatedOrderIds

  for (const orderId of orderIdsToNote) {
    await createOrderNote({
      orderId,
      content,
      type: 'SYSTEM_UPDATE',
      authorId: params.actorId,
      authorName,
      activityType: 'CUSTOMER_CHANGE',
      oldValue: params.oldUserLabel.slice(0, 255),
      newValue: params.newUserLabel.slice(0, 255),
      isInternal: true
    })
  }
}

/**
 * Reassign customer on a quote and all related orders/invoices by updating
 * organizationId and userId only — no other fields are modified.
 */
export async function changeQuoteCustomer(
  quoteNumericId: number,
  newUserId: number,
  actorId?: number,
  actorName?: string
) {
  try {
    const result = await applyQuoteCustomerReassignment(quoteNumericId, newUserId)
    if (!result) return null

    const { getQuoteById } = await import('../quotes')
    if (result === 'unchanged') {
      return getQuoteById(quoteNumericId)
    }

    await writeCustomerChangeNotes({
      quoteNumericId,
      quoteId: result.quoteId,
      relatedOrderIds: result.relatedOrderIds,
      oldUserLabel: result.oldUserLabel,
      newUserLabel: result.newUserLabel,
      organizationId: result.organizationId,
      newUserId,
      ordersUpdated: result.ordersUpdated,
      invoicesUpdated: result.invoicesUpdated,
      draftInvoicesUpdated: result.draftInvoicesUpdated,
      actorId,
      actorName
    })

    return getQuoteById(quoteNumericId)
  } catch (error) {
    console.error('Error changing quote customer:', error)
    return null
  }
}

/**
 * Reassign customer on a quote and all related orders/invoices by updating
 * organizationId and userId only — no other fields are modified.
 */
export async function changeOrderCustomer(
  orderId: number,
  newUserId: number,
  actorId?: number,
  actorName?: string
): Promise<Order | null> {
  try {
    const currentOrder = await prisma.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: {
        quote: { select: { id: true, quoteId: true } }
      }
    })

    if (!currentOrder?.quote) {
      console.error('Order or quote not found for customer change')
      return null
    }

    const result = await applyQuoteCustomerReassignment(currentOrder.quoteId, newUserId)
    if (!result) return null

    const { getOrderById } = await import('../orders')
    if (result === 'unchanged') {
      return getOrderById(orderId)
    }

    await writeCustomerChangeNotes({
      quoteNumericId: currentOrder.quoteId,
      quoteId: result.quoteId,
      relatedOrderIds: result.relatedOrderIds,
      noteOrderId: orderId,
      oldUserLabel: result.oldUserLabel,
      newUserLabel: result.newUserLabel,
      organizationId: result.organizationId,
      newUserId,
      ordersUpdated: result.ordersUpdated,
      invoicesUpdated: result.invoicesUpdated,
      draftInvoicesUpdated: result.draftInvoicesUpdated,
      actorId,
      actorName
    })

    return getOrderById(orderId)
  } catch (error) {
    console.error('Error changing order customer:', error)
    return null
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
    const currentOrder = await prisma.order.findFirst({
      where: {
        id: orderId,
        deletedAt: null
      },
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
        invoices: {
          where: {
            deletedAt: null
          }
        }, // Include active invoices for this order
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

    const { syncOrderBridgeOnOrderUpdate } = await import(
      '../services/order-webhook-service'
    )
    syncOrderBridgeOnOrderUpdate(orderId, { target_status: 'dispatched' })
    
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
  dispatchInstructions?: string,
  emailCustomer?: boolean,
  emailCarrier?: boolean
): Promise<Order | null> {
  try {
    // Get current order to log the status change
    const currentOrder = await prisma.order.findFirst({
      where: {
        id: orderId,
        deletedAt: null
      }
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
      status: statusMap[status],
      ...(emailCustomer !== undefined && { emailCustomerOnStatusChange: emailCustomer }),
      ...(emailCarrier !== undefined && { emailCarrierOnStatusChange: emailCarrier })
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
        if (trackingData.estimated_pickup_date) {
          // Parse YYYY-MM-DD as local noon to avoid timezone day-shift
          const datePart = String(trackingData.estimated_pickup_date).split('T')[0]
          const [year, month, day] = datePart.split('-').map(Number)
          updateData.estimatedPickupDate = new Date(year, month - 1, day, 12, 0, 0)
        } else {
          updateData.estimatedPickupDate = null
        }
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
        if (trackingData.estimated_delivery_date) {
          // Parse YYYY-MM-DD as local noon to avoid timezone day-shift
          const datePart = String(trackingData.estimated_delivery_date).split('T')[0]
          const [year, month, day] = datePart.split('-').map(Number)
          updateData.estimatedDeliveryDate = new Date(year, month - 1, day, 12, 0, 0)
        } else {
          updateData.estimatedDeliveryDate = null
        }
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
        invoices: {
          where: {
            deletedAt: null
          }
        } // Include active invoices for this order
      }
    })

    // Log estimated date changes for "original vs updated" display (only when value actually changed)
    const toDateOnly = (d: Date | string | null): string | null =>
      d ? new Date(d).toISOString().split('T')[0] : null
    if (trackingData?.estimated_pickup_date !== undefined) {
      const oldVal = toDateOnly(currentOrder.estimatedPickupDate)
      const newVal = toDateOnly(trackingData.estimated_pickup_date ? new Date(trackingData.estimated_pickup_date) : null)
      if (oldVal !== newVal) {
        await createOrderNote({
          orderId,
          content: `Estimated pickup date ${oldVal ? `changed from ${oldVal} to ` : 'set to '}${newVal || 'TBD'}.`,
          type: 'SYSTEM_UPDATE',
          authorId: authorId ?? undefined,
          authorName: authorName || 'System',
          activityType: 'estimated_pickup_update',
          oldValue: oldVal ?? undefined,
          newValue: newVal ?? undefined,
          isInternal: true
        })
      }
    }
    if (trackingData?.estimated_delivery_date !== undefined) {
      const oldVal = toDateOnly(currentOrder.estimatedDeliveryDate)
      const newVal = toDateOnly(trackingData.estimated_delivery_date ? new Date(trackingData.estimated_delivery_date) : null)
      if (oldVal !== newVal) {
        await createOrderNote({
          orderId,
          content: `Estimated delivery date ${oldVal ? `changed from ${oldVal} to ` : 'set to '}${newVal || 'TBD'}.`,
          type: 'SYSTEM_UPDATE',
          authorId: authorId ?? undefined,
          authorName: authorName || 'System',
          activityType: 'estimated_delivery_update',
          oldValue: oldVal ?? undefined,
          newValue: newVal ?? undefined,
          isInternal: true
        })
      }
    }

    // On final delivery, confirm existing Zoho invoice instead of creating a new one.
    // Email invoice only when "notify customer" checkbox is explicitly enabled.
    // Only run on actual status transition into delivered.
    if (oldStatus !== 'delivered' && status.toLowerCase() === 'delivered') {
      try {
        const latestInvoice = await prisma.invoice.findFirst({
          where: {
            orderId,
            deletedAt: null,
            status: { not: 'CANCELLED' }
          },
          orderBy: { createdAt: 'desc' },
          select: { id: true, invoiceId: true }
        })

        if (latestInvoice?.id && emailCustomer === true) {
          await sendInvoiceEmailWithAttachment(latestInvoice.id)
          console.log(`✅ Invoice emailed for delivered order ${updatedOrder.orderId}`)
        } else if (latestInvoice?.id) {
          console.log(`✅ Delivery reached for order ${updatedOrder.orderId} (customer email unchecked)`)
        } else {
          console.warn(`⚠️ No active invoice found to email for delivered order ${updatedOrder.orderId}`)
        }

        const { syncInvoiceDatesOnDelivery } = await import('../services/invoice-delivery-date-sync-service')
        const { markZohoInvoiceConfirmedForOrder } = await import('../services/zoho-order-finance-service')
        await syncInvoiceDatesOnDelivery(orderId)
        await markZohoInvoiceConfirmedForOrder(orderId)
      } catch (deliveryInvoiceError) {
        console.error(`❌ Failed delivery invoice confirmation flow for order ${updatedOrder.orderId}:`, deliveryInvoiceError)
      }
    }

    // Create notification for order status change (skip for dispatch and pickup to prevent redundant emails).
    // Respect explicit customer email flag; do not auto-send if unchecked/undefined.
    const shouldNotifyCustomer = updatedOrder.emailCustomerOnStatusChange === true
    if (status.toLowerCase() !== 'confirmed' && status.toLowerCase() !== 'in_transit' && shouldNotifyCustomer) {
      try {
        const { createOrderUpdateNotification, createDeliveryNotification } = await import('../notifications')
        
        const statusMessages = {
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
          vehicle: updatedOrder.quote?.vehicles?.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', ') || 'Vehicle',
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
            { status: 'Delivered', skipDelivery: !shouldNotifyCustomer }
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
              skipDelivery: !shouldNotifyCustomer,
              ...orderDetails
            }
          )
        }
        
        console.log(`✅ Notification created for order ${updatedOrder.orderId} status: ${status}`)
      } catch (notifError) {
        console.error('Error creating order status notification:', notifError)
      }
    } else {
      console.log(`ℹ️ Skipping customer status notification (dispatch flow or customer email disabled)`)
    }

    // Send dispatch notification to carrier if order is being confirmed (dispatched)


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

    const { syncOrderBridgeOnOrderUpdate } = await import(
      '../services/order-webhook-service'
    )
    syncOrderBridgeOnOrderUpdate(orderId)
    
    return transformed
  } catch (error) {
    console.error('Error updating order status:', error)
    return null
  }
}

export async function deleteOrder(orderId: number, actorId?: number | null): Promise<boolean> {
  try {
    const now = new Date()
    const deletedById = typeof actorId === 'number' && !Number.isNaN(actorId) ? actorId : null

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        select: { id: true }
      })

      if (!order) {
        return false
      }

      await tx.invoice.updateMany({
        where: {
          orderId,
          deletedAt: null
        },
        data: {
          deletedAt: now,
          deletedById
        }
      })

      await tx.order.update({
        where: { id: orderId },
        data: {
          deletedAt: now,
          deletedById
        }
      })

      return true
    })

    if (result) {
      const { syncOrderBridgeOnOrderDelete } = await import(
        '../services/order-webhook-service'
      )
      syncOrderBridgeOnOrderDelete(orderId)
    }

    return result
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
      const updated = await updateOrderStatus(orderId, status, undefined, undefined, undefined, undefined, true, false)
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
        deletedAt: null,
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
        invoices: {
          where: {
            deletedAt: null
          }
        } // Include active invoices for this order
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