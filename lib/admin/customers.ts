import { prisma } from '../prisma'
import { Prisma } from '@prisma/client'
import { getRelatedOrganizationIds, recordBelongsToOrganizations } from './organization-ids'

/** One row in the admin list = one organization + its primary contact user. */
export interface CustomerOrganizationSummary {
  id: number
  name: string
  slug: string | null
  status: string
  created_at: string
  updated_at: string
}

export interface CustomerPrimaryUserSummary {
  id: number
  first_name: string
  last_name: string
  email: string
  phone?: string
  company?: string
}

export interface Customer {
  /** Primary user id (contact / portal user); detail URLs use this id. */
  id: number
  first_name: string
  last_name: string
  email: string
  phone?: string
  company?: string
  status: 'active' | 'inactive' | 'suspended'
  address?: string
  city?: string
  state?: string
  zip?: string
  total_quotes: number
  total_orders: number
  total_spent: number
  avg_order_value: number
  last_order_date?: string
  last_login?: string
  /** Org row timestamps (when list is org-scoped). */
  created_at: string
  updated_at: string
  customer_type: 'individual' | 'business'
  credit_limit?: number
  payment_method?: string
  /** Flat org fields (backward compatible). */
  organization_id?: number
  organization_name?: string
  /** Nested org + primary user (explicit shape for org-level list). */
  organization?: CustomerOrganizationSummary
  primary_user?: CustomerPrimaryUserSummary
}

export interface CustomerFilters {
  status?: string
  customer_type?: 'individual' | 'business'
  search?: string
  sort_by?: 'created_at' | 'updated_at' | 'first_name' | 'last_name' | 'company' | 'total_spent' | 'total_orders'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
  date_range?: {
    start: string
    end: string
  }
}

export interface CustomerStats {
  total_customers: number
  active_customers: number
  inactive_customers: number
  suspended_customers: number
  business_customers: number
  individual_customers: number
  total_revenue: number
  avg_order_value: number
  customers_this_month: number
  avg_quotes_per_customer: number
}

/**
 * SQL shape equivalent to getAllCustomers: **one row per organization** whose primary user is a customer.
 *
 * ```sql
 * SELECT o.*
 * FROM organizations o
 * INNER JOIN users u ON o.primary_user_id = u.id
 * WHERE u.deleted_at IS NULL
 *   AND u.role = 'customer'
 *   -- Optional: AND u.status = $status
 *   -- Optional: AND u.company <> ''           -- business; individual: u.company = ''
 *   -- Optional: AND o.created_at BETWEEN $start AND $end
 *   -- Optional: search on u.* + addresses.address (ILIKE)
 * ORDER BY o.created_at DESC
 * LIMIT :limit OFFSET :offset;
 * ```
 *
 * Metrics (quotes, orders, spend) are computed for **that organization** only
 * (`organization_id` on quotes, orders, invoices).
 */
export async function getAllCustomers(filters: CustomerFilters = {}): Promise<{
  customers: Customer[]
  total: number
}> {
  try {
    const userBase: Prisma.UserWhereInput = {
      deletedAt: null,
      role: 'CUSTOMER',
    }

    if (filters.status) {
      const statusUpper = filters.status.toUpperCase()
      if (['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(statusUpper)) {
        userBase.status = statusUpper as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
      }
    }

    if (filters.customer_type === 'business') {
      userBase.company = { not: '' }
    } else if (filters.customer_type === 'individual') {
      userBase.company = ''
    }

    const orgWhere: Prisma.OrganizationWhereInput = {
      primaryUserId: { not: null },
    }

    if (filters.search) {
      const search = (filters.search || '').trim()
      const userSearchConditions: Prisma.UserWhereInput[] = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        {
          addresses: {
            some: {
              address: { contains: search, mode: 'insensitive' },
            },
          },
        },
      ]
      const words = search.split(/\s+/).filter(Boolean)
      if (words.length > 1) {
        userSearchConditions.push({
          AND: words.map((word) => ({
            OR: [
              { firstName: { contains: word, mode: 'insensitive' } },
              { lastName: { contains: word, mode: 'insensitive' } },
              { email: { contains: word, mode: 'insensitive' } },
              { company: { contains: word, mode: 'insensitive' } },
              { phone: { contains: word, mode: 'insensitive' } },
              {
                addresses: {
                  some: {
                    address: { contains: word, mode: 'insensitive' },
                  },
                },
              },
            ],
          })),
        })
      }
      orgWhere.AND = [
        { primaryUser: userBase },
        {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { slug: { contains: search, mode: 'insensitive' } },
            { primaryUser: { ...userBase, OR: userSearchConditions } },
          ],
        },
      ]
    } else {
      orgWhere.primaryUser = userBase
    }

    if (filters.date_range) {
      orgWhere.createdAt = {
        gte: new Date(filters.date_range.start),
        lte: new Date(filters.date_range.end),
      }
    }

    const sortBy = filters.sort_by || 'created_at'
    const sortOrder = filters.sort_order || 'desc'
    let orderBy: Prisma.OrganizationOrderByWithRelationInput = {}
    switch (sortBy) {
      case 'created_at':
        orderBy = { createdAt: sortOrder }
        break
      case 'updated_at':
        orderBy = { updatedAt: sortOrder }
        break
      case 'first_name':
        orderBy = { primaryUser: { firstName: sortOrder } }
        break
      case 'last_name':
        orderBy = { primaryUser: { lastName: sortOrder } }
        break
      case 'company':
        orderBy = { primaryUser: { company: sortOrder } }
        break
      default:
        orderBy = { createdAt: sortOrder }
    }

    const total = await prisma.organization.count({ where: orgWhere })

    const orgs = await prisma.organization.findMany({
      where: orgWhere,
      include: {
        primaryUser: {
          include: {
            quotes: true,
            orders: true,
            invoices: true,
            addresses: {
              orderBy: [{ isMain: 'desc' }, { createdAt: 'asc' }],
            },
          },
        },
      },
      orderBy,
      take: filters.limit,
      skip: filters.offset,
    })

    const customers = await Promise.all(
      orgs.map(async (org) => {
        const user = org.primaryUser
        if (!user) return null
        return transformOrgPrimaryUserToCustomer(org, user)
      })
    )

    return {
      customers: customers.filter((c): c is Customer => c !== null),
      total,
    }
  } catch (error) {
    console.error('Error getting all customers:', error)
    return { customers: [], total: 0 }
  }
}

export async function getCustomerStats(): Promise<CustomerStats> {
  try {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)
    
    const orgWhere: Prisma.OrganizationWhereInput = {
      primaryUserId: { not: null },
      primaryUser: {
        deletedAt: null,
        role: 'CUSTOMER',
      },
    }

    const orgs = await prisma.organization.findMany({
      where: orgWhere,
      include: {
        primaryUser: {
          include: {
            quotes: true,
            orders: true,
            invoices: true,
          },
        },
      },
    })

    let totalRevenue = 0
    let totalOrderValues = 0
    let totalOrderCount = 0
    let totalQuotes = 0
    let activeCustomers = 0
    let inactiveCustomers = 0
    let suspendedCustomers = 0
    let businessCustomers = 0
    let individualCustomers = 0
    let customersThisMonth = 0

    for (const org of orgs) {
      const user = org.primaryUser
      if (!user) continue
      const customerData = await transformOrgPrimaryUserToCustomer(org, user)

      switch (customerData.status) {
        case 'active':
          activeCustomers++
          break
        case 'inactive':
          inactiveCustomers++
          break
        case 'suspended':
          suspendedCustomers++
          break
      }

      if (customerData.customer_type === 'business') {
        businessCustomers++
      } else {
        individualCustomers++
      }

      totalRevenue += customerData.total_spent
      totalOrderCount += customerData.total_orders
      if (customerData.total_orders > 0) {
        totalOrderValues += customerData.total_spent
      }

      totalQuotes += customerData.total_quotes

      if (org.createdAt >= startOfMonth) {
        customersThisMonth++
      }
    }

    const avgOrderValue = totalOrderCount > 0 ? Math.round(totalRevenue / totalOrderCount) : 0
    const avgQuotesPerCustomer = orgs.length > 0 ? Math.round(totalQuotes / orgs.length) : 0

    return {
      total_customers: orgs.length,
      active_customers: activeCustomers,
      inactive_customers: inactiveCustomers,
      suspended_customers: suspendedCustomers,
      business_customers: businessCustomers,
      individual_customers: individualCustomers,
      total_revenue: Math.round(totalRevenue),
      avg_order_value: avgOrderValue,
      customers_this_month: customersThisMonth,
      avg_quotes_per_customer: avgQuotesPerCustomer
    }
  } catch (error) {
    console.error('Error getting customer stats:', error)
    return {
      total_customers: 0,
      active_customers: 0,
      inactive_customers: 0,
      suspended_customers: 0,
      business_customers: 0,
      individual_customers: 0,
      total_revenue: 0,
      avg_order_value: 0,
      customers_this_month: 0,
      avg_quotes_per_customer: 0
    }
  }
}

export async function getCustomerById(customerId: number): Promise<Customer | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { 
        id: customerId,
        role: 'CUSTOMER',
        deletedAt: null,
      },
      include: {
        quotes: {
          include: {
            orders: {
              include: {
                invoices: true
              }
            }
          }
        },
        orders: {
          include: {
            invoices: true
          }
        },
        invoices: true
      }
    })
    
    if (!user) {
      return null
    }
    
    return await transformUserToCustomer(user)
  } catch (error) {
    console.error('Error getting customer by ID:', error)
    return null
  }
}

export async function updateCustomerStatus(
  customerId: number,
  status: 'active' | 'inactive' | 'suspended'
): Promise<Customer | null> {
  return updateCustomer(customerId, { status })
}

export async function createCustomer(customerData: {
  first_name: string
  last_name: string
  email: string
  phone?: string
  company?: string
  customer_type?: 'individual' | 'business'
  additional_data?: any
}): Promise<Customer | null> {
  try {
    // Create the user record
    const user = await prisma.user.create({
      data: {
        email: customerData.email,
        firstName: customerData.first_name,
        lastName: customerData.last_name,
        company: customerData.company || '',
        role: 'CUSTOMER',
        passwordHash: 'temp_password_hash' // In real app, generate proper hash
      },
      include: {
        quotes: {
          include: {
            orders: {
              include: {
                invoices: true
              }
            }
          }
        },
        orders: {
          include: {
            invoices: true
          }
        },
        invoices: true,
        addresses: true
      }
    })
    
    // If additional data is provided, create addresses
    if (customerData.additional_data?.addresses) {
      const addresses = customerData.additional_data.addresses
      for (const address of addresses) {
        if (address.street && address.city && address.province && address.postalCode) {
          await prisma.address.create({
            data: {
              userId: user.id,
              name: address.label || 'Address',
              address: `${address.street}, ${address.city}, ${address.province} ${address.postalCode}`,
              isMain: address.isPrimary || false,
              placeDetails: {
                street: address.street,
                city: address.city,
                province: address.province,
                postalCode: address.postalCode,
                label: address.label
              }
            }
          })
        }
      }
    }
    
    // Fetch the complete user with addresses
    const completeUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        quotes: {
          include: {
            orders: {
              include: {
                invoices: true
              }
            }
          }
        },
        orders: {
          include: {
            invoices: true
          }
        },
        invoices: true,
        addresses: true
      }
    })
    
    if (!completeUser) {
      return null
    }
    
    return await transformUserToCustomer(completeUser)
  } catch (error) {
    console.error('Error creating customer:', error)
    return null
  }
}

// Enhanced customer interfaces for detailed views
export interface CustomerContact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
  customerId: number
  created_at: string
}

export interface CustomerAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
  customerId: number
  created_at: string
}

export interface CustomerOrder {
  id: number
  orderNumber: string
  date: string
  route: string
  vehicle: string
  total: number
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  items: number
  customerId: number
  customerName?: string
}

export interface CustomerInvoice {
  id: number
  invoiceNumber: string
  date: string
  dueDate: string
  amount: number
  status: 'paid' | 'pending' | 'overdue' | 'cancelled'
  customerId: number
}

// Enhanced customer interface for detailed view
export interface DetailedCustomer extends Customer {
  billing_email?: string
  billing_address?: string
  billing_city?: string
  billing_state?: string
  billing_zip?: string
  notes?: string
  internal_notes?: string
}

// Get detailed customer information with all related data
export async function getDetailedCustomer(customerId: number, options?: { organizationId?: number }) {
  try {
    const user = await prisma.user.findUnique({
      where: { 
        id: customerId,
        role: 'CUSTOMER',
        deletedAt: null,
      },
      include: {
        customerActivities: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        customerStats: {
          orderBy: { year: 'desc' }
        },
        addresses: {
          orderBy: [
            { isMain: 'desc' },
            { isPersonal: 'desc' },
            { createdAt: 'asc' }
          ]
        },
        quotes: {
          include: {
            orders: {
              include: {
                invoices: true
              }
            }
          }
        },
        orders: {
          include: {
            invoices: true
          }
        },
        invoices: {
          orderBy: { createdAt: 'desc' }
        }
      }
    })
    
    if (!user) {
      return null
    }

    const membershipInclude = {
      select: {
        portalStatus: true,
        role: true,
        userId: true,
        user: {
          include: {
            quotes: true,
            orders: {
              include: {
                invoices: true
              }
            },
            invoices: true,
            addresses: {
              orderBy: [
                { isMain: 'desc' as const },
                { isPersonal: 'desc' as const },
                { createdAt: 'asc' as const }
              ]
            }
          }
        }
      }
    }

    // Load child users via OrganizationMembership (current schema).
    const orgWithMembers = options?.organizationId
      ? await prisma.organization.findUnique({
          where: { id: options.organizationId },
          include: { memberships: membershipInclude },
        })
      : await prisma.organization.findFirst({
          where: { primaryUserId: customerId },
          include: { memberships: membershipInclude },
        })

    const companyOrgIds = options?.organizationId
      ? await getRelatedOrganizationIds(options.organizationId)
      : null

    const inCompany = (record: { organizationId?: number | null; deletedAt?: Date | null }) =>
      !record.deletedAt && recordBelongsToOrganizations(record.organizationId, companyOrgIds)

    const memberships: any[] = orgWithMembers?.memberships || []
    const ownerMembership = memberships.find((m: any) => m.userId === customerId)
    const organizationUsers: any[] = memberships
      .filter((m: any) => m.userId !== customerId)
      .map((m: any) => ({
      ...m.user,
      organizationRole: m.role,
      membershipPortalStatus: m.portalStatus,
    }))

    const primaryQuotes = (user.quotes || []).filter(inCompany)
    const primaryOrders = (user.orders || []).filter(inCompany)
    const primaryInvoices = (user.invoices || []).filter(inCompany)

    // Initialize with main user's data for this company only
    let totalQuotes = primaryQuotes.length
    let totalOrders = primaryOrders.length
    let totalSpent = primaryInvoices.reduce((acc: any, invoice: any) => acc + (parseFloat(invoice.totalAmount?.toString()) || 0), 0) || 0
    
    // Calculate active quotes and orders for main user
    const activeQuoteStatuses = ['REQUESTED', 'SENT', 'SOURCING_RATES', 'READY_FOR_REVIEW', 'CARRIER_ASSIGNED']
    const activeOrderStatuses = ['PENDING', 'CONFIRMED', 'IN_TRANSIT' , 'DELIVERED']
    
    let activeQuotes = primaryQuotes.filter((quote: any) => activeQuoteStatuses.includes(quote.status))?.length || 0
    let activeOrders = primaryOrders.filter((order: any) => activeOrderStatuses.includes(order.status))?.length || 0

    // Collect all orders from main user and sub-users to find the actual last order date
    let allOrders = [...primaryOrders]
    let lastOrderDate: Date | null = null

    // Add sub-users data scoped to this company (skip other orgs like test companies)
    organizationUsers.forEach((subUser: any) => {
      const subQuotes = (subUser.quotes || []).filter(inCompany)
      const subOrders = (subUser.orders || []).filter(inCompany)
      const subInvoices = (subUser.invoices || []).filter(inCompany)

      totalQuotes += subQuotes.length
      totalOrders += subOrders.length
      totalSpent += subInvoices.reduce((acc: any, invoice: any) => acc + (parseFloat(invoice.totalAmount?.toString()) || 0), 0) || 0
      
      activeQuotes += subQuotes.filter((quote: any) => activeQuoteStatuses.includes(quote.status))?.length || 0
      activeOrders += subOrders.filter((order: any) => activeOrderStatuses.includes(order.status))?.length || 0
      
      allOrders = [...allOrders, ...subOrders]
    })

    // Find the most recent order date from all users in the company
    if (allOrders.length > 0) {
      const sortedOrders = allOrders.sort((a: any, b: any) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      lastOrderDate = new Date(sortedOrders[0].createdAt)
    }
    
    // Transform the user data to match frontend interface
    const customer = {
      id: user.id.toString(),
      name: user.company || `${user.firstName} ${user.lastName}`,
      type: user.customerType?.toLowerCase() || 'individual',
      status: user.status?.toLowerCase() || 'active',
      rating: user.rating ? parseFloat(user.rating.toString()) : 0,
      totalOrders: totalOrders,
      totalSpent: totalSpent,
      averageOrderValue: parseFloat(user.averageOrderValue.toString()),
      contactPerson: user.contactPerson || `${user.firstName} ${user.lastName}`,
      phone: user.phone || '',
      email: user.email,
      address: user.address || '',
      paymentTerms: user.paymentTerms || 'Net 30',
      creditLimit: user.creditLimit ? parseFloat(user.creditLimit.toString()) : 0,
      currentBalance: parseFloat(user.currentBalance.toString()),
      preferredCarriers: user.preferredCarriers,
      lastOrderDate: lastOrderDate ? lastOrderDate.toISOString().split('T')[0] : '',
      joinedDate: user.createdAt.toISOString().split('T')[0],
      accountManager: user.accountManager || '',
      activeQuotes: activeQuotes,
      activeOrders: activeOrders,
      overdueInvoices: user.overdueInvoices,
      paymentVelocity: user.paymentVelocity,
      creditStatus: user.creditStatus,
      preferredService: user.preferredService || '',
      billingAddress: user.billingAddress, // Include billing address from database
      portalAccess: {
        status: user.portalStatus?.toLowerCase() || 'active',
        lastLogin: user.lastLogin ? 
          Math.floor((Date.now() - new Date(user.lastLogin).getTime()) / (1000 * 60 * 60 * 24)) + ' days ago' : 
          'Never',
        userCount: 1 + (organizationUsers.length || 0) // Main user + all organization users
      },
      contacts: [
        // Customer as primary contact
        {
          id: `customer-${user.id}`,
          name: `${user.firstName} ${user.lastName}`,
          role: 'PRIMARY',
          phone: user.phone || '',
          email: user.email,
          isPrimary: true,
          hasPortalAccess: (ownerMembership?.portalStatus || user.portalStatus) === 'ACTIVE'
        },
        // Organization users as additional contacts
        ...organizationUsers.map((orgUser: any) => ({
          id: orgUser.id.toString(),
          name: `${orgUser.firstName} ${orgUser.lastName}`,
          role: orgUser.organizationRole,
          phone: orgUser.phone || '',
          email: orgUser.email,
          isPrimary: false,
          hasPortalAccess: orgUser.membershipPortalStatus === 'ACTIVE'
        }))
      ],
      savedAddresses: [
        // Main user addresses
        ...user.addresses.map(address => ({
          id: address.id.toString(),
          label: address.name,
          address: address.address,
          isMain: address.isMain,
          placeDetails: address.placeDetails,
          contactPhone: address.contactPhone,
          contactPerson: address.contactPerson,
          userId: user.id.toString(),
          userName: `${user.firstName} ${user.lastName}`
        })),
        // Organization users addresses
        ...organizationUsers.flatMap((orgUser: any) => 
          orgUser.addresses.map((address: any) => ({
            id: address.id.toString(),
            label: address.name,
            address: address.address,
            isMain: address.isMain,
            placeDetails: address.placeDetails,
            contactPhone: address.contactPhone,
            contactPerson: address.contactPerson,
            userId: orgUser.id.toString(),
            userName: `${orgUser.firstName} ${orgUser.lastName}`
          }))
        )
      ],
      // Transform activities
      currentActivity: user.customerActivities.map(activity => ({
        id: activity.id,
        type: activity.type.toLowerCase(),
        title: activity.title,
        description: activity.description,
        date: activity.createdAt.toISOString().split('T')[0],
        status: activity.status,
        amount: activity.amount ? parseFloat(activity.amount.toString()) : undefined
      })),
      // Transform stats
      stats: user.customerStats.map(stat => ({
        month: stat.month,
        orders: stat.orders,
        revenue: parseFloat(stat.revenue.toString()),
        satisfaction: parseFloat(stat.satisfaction.toString())
      })),
      // Recent orders for order history tab - now includes company-wide orders
      recentOrders: await getCustomerOrders(user.id, { limit: 10, organizationId: options?.organizationId }),
      // Customer invoices for billing tab
      customerInvoices: primaryInvoices.map(invoice => ({
        id: invoice.invoiceId,
        invoice_number: invoice.invoiceId,
        order_id: `CF-${invoice.orderId}`,
        amount: parseFloat(invoice.totalAmount.toString()),
        due_date: invoice.dueDate.toISOString().split('T')[0],
        issue_date: invoice.issueDate.toISOString().split('T')[0],
        payment_status: invoice.status.toLowerCase()
      }))
    }
    
    return customer
  } catch (error) {
    console.error('Error getting detailed customer:', error)
    return null
  }
}

// Get detailed customer information by organization id (org-first details view)
export async function getDetailedCustomerByOrganizationId(organizationId: number) {
  try {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        primaryUserId: true,
        primaryUser: {
          select: {
            id: true,
            role: true,
            deletedAt: true,
          },
        },
      },
    })

    if (!organization?.primaryUserId || !organization.primaryUser) {
      return null
    }

    if (organization.primaryUser.deletedAt || organization.primaryUser.role !== 'CUSTOMER') {
      return null
    }

    const detailed = await getDetailedCustomer(organization.primaryUserId, {
      organizationId: organization.id,
    })
    if (!detailed) return null

    return {
      ...detailed,
      organization_id: organization.id,
      organization_name: organization.name,
      primary_user_id: organization.primaryUserId.toString(),
      // Org-level "joined" date for org-first detail page
      joinedDate: organization.createdAt.toISOString().split('T')[0],
      // Prefer org name as headline in org-first details
      name: organization.name || detailed.name,
    }
  } catch (error) {
    console.error('Error getting detailed customer by organization ID:', error)
    return null
  }
}

// Update customer information
export async function updateCustomer(customerId: number, updateData: any): Promise<Customer | null> {
  try {
    const updateFields: any = {}
    
    // Basic info fields
    if (updateData.first_name) updateFields.firstName = updateData.first_name
    if (updateData.last_name) updateFields.lastName = updateData.last_name
    if (updateData.email) updateFields.email = updateData.email
    if (updateData.phone !== undefined) updateFields.phone = updateData.phone
    if (updateData.company !== undefined) updateFields.company = String(updateData.company).trim()
    
    // Customer type
    if (updateData.customer_type) {
      if (updateData.customer_type === 'individual') {
        updateFields.customerType = 'INDIVIDUAL'
      } else if (updateData.customer_type === 'dealership') {
        updateFields.customerType = 'DEALERSHIP'
      } else if (updateData.customer_type === 'fleet') {
        updateFields.customerType = 'FLEET'
      }
    }
    
    // Billing fields
    if (updateData.billing_email !== undefined) updateFields.billingEmail = updateData.billing_email
    if (updateData.credit_limit !== undefined) updateFields.creditLimit = parseFloat(updateData.credit_limit) || 0
    if (updateData.payment_method !== undefined) updateFields.paymentMethod = updateData.payment_method
    if (updateData.billingAddress !== undefined) updateFields.billingAddress = updateData.billingAddress
    if (updateData.billing_address !== undefined) updateFields.billingAddress = updateData.billing_address
    if (updateData.billing_city !== undefined) updateFields.billingCity = updateData.billing_city
    if (updateData.billing_state !== undefined) updateFields.billingState = updateData.billing_state
    if (updateData.billing_zip !== undefined) updateFields.billingZip = updateData.billing_zip
    
    // Notes
    if (updateData.notes !== undefined) updateFields.notes = updateData.notes
    if (updateData.internal_notes !== undefined) updateFields.internalNotes = updateData.internal_notes
    
    // Preferred carriers - stored as JSON array
    if (updateData.preferredCarriers !== undefined) {
      updateFields.preferredCarriers = updateData.preferredCarriers
    }

    // Account status
    if (updateData.status !== undefined) {
      const statusLower = String(updateData.status).toLowerCase()
      if (['active', 'inactive', 'suspended'].includes(statusLower)) {
        const statusUpper = statusLower.toUpperCase() as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
        updateFields.status = statusUpper
        if (statusUpper === 'ACTIVE') {
          updateFields.portalStatus = 'ACTIVE'
        } else if (statusUpper === 'SUSPENDED') {
          updateFields.portalStatus = 'SUSPENDED'
        }
      }
    }

    if (Object.keys(updateFields).length === 0) {
      return await getCustomerById(customerId)
    }

    await prisma.user.update({
      where: { id: customerId },
      data: updateFields
    })

    // Detail page headline is Organization.name (scope=organization). Keep it in sync
    // with User.company so a rename survives refresh.
    if (updateFields.company !== undefined) {
      const requestedOrgId = Number(updateData.organization_id ?? updateData.organizationId)
      const hasSpecificOrg = Number.isInteger(requestedOrgId) && requestedOrgId > 0

      if (hasSpecificOrg) {
        await prisma.organization.updateMany({
          where: { id: requestedOrgId, primaryUserId: customerId },
          data: { name: updateFields.company },
        })
      } else {
        const ownedOrg = await prisma.organization.findFirst({
          where: { primaryUserId: customerId },
          select: { id: true },
          orderBy: { createdAt: 'asc' },
        })
        if (ownedOrg) {
          await prisma.organization.update({
            where: { id: ownedOrg.id },
            data: { name: updateFields.company },
          })
        }
      }
    }

    if (updateFields.portalStatus) {
      const org = await (prisma as any).organization.findFirst({
        where: { primaryUserId: customerId },
        select: { id: true },
      })
      if (org) {
        await (prisma as any).organizationMembership.updateMany({
          where: { organizationId: org.id },
          data: { portalStatus: updateFields.portalStatus },
        })
        const memberships = await (prisma as any).organizationMembership.findMany({
          where: { organizationId: org.id },
          select: { userId: true },
        })
        const memberIds = memberships
          .map((m: { userId: number }) => m.userId)
          .filter((id: number) => id !== customerId)
        if (memberIds.length > 0) {
          await prisma.user.updateMany({
            where: { id: { in: memberIds } },
            data: { portalStatus: updateFields.portalStatus },
          })
        }
      }
    }

    // Handle addresses if provided
    if (updateData.addresses && Array.isArray(updateData.addresses)) {
      // First, delete all existing addresses for this user
      await prisma.address.deleteMany({
        where: { userId: customerId }
      })

      // Then create new addresses
      for (const addressData of updateData.addresses) {
        await prisma.address.create({
          data: {
            userId: customerId,
            name: addressData.name,
            address: addressData.address,
            isMain: addressData.isMain || false,
            isPersonal: addressData.isPersonal || false,
            contactPerson: addressData.contactPerson || null,
            contactPhone: addressData.contactPhone || null,
            placeDetails: addressData.placeDetails || null
          }
        })
      }
    }
    
    return await getCustomerById(customerId)
  } catch (error) {
    console.error('Error updating customer:', error)
    return null
  }
}

// Get customer contacts (mock implementation)
export async function getCustomerContacts(customerId: number): Promise<CustomerContact[]> {
  try {
    // In a real app, this would query a customer_contacts table
    // For now, return the customer as the primary contact
    const customer = await getCustomerById(customerId)
    if (!customer) return []
    
    return [
      {
        id: `${customerId}-primary`,
        name: `${customer.first_name} ${customer.last_name}`,
        role: 'Primary Contact',
        phone: customer.phone || '',
        email: customer.email,
        isPrimary: true,
        customerId: customerId,
        created_at: customer.created_at
      }
    ]
  } catch (error) {
    console.error('Error getting customer contacts:', error)
    return []
  }
}

// Add customer contact (creates organization user)
export async function addCustomerContact(customerId: number, contactData: any): Promise<CustomerContact | null> {
  try {
    // Get the parent organization to copy company name
    const parentOrg = await prisma.user.findUnique({
      where: { id: customerId },
      select: { company: true }
    })

    if (!parentOrg) {
      throw new Error('Parent organization not found')
    }

    // Split name into firstName and lastName
    const nameParts = contactData.name.trim().split(' ')
    const firstName = nameParts[0] || ''
    const lastName = nameParts.slice(1).join(' ') || ''

    // Map incoming role to contact role (admin or member only).
    // Note: we cannot store this on `User.organizationRole` because that field doesn't exist in the current Prisma schema.
    let organizationRole: 'ADMIN' | 'MEMBER' = 'MEMBER'
    if (contactData.role && String(contactData.role).toLowerCase().includes('admin')) {
      organizationRole = 'ADMIN'
    }

    // Multi-org behavior: reuse existing user by email if present,
    // otherwise create a new customer user.
    const existingUser = await prisma.user.findUnique({
      where: { email: String(contactData.email).toLowerCase() }
    })

    const isExistingUser = Boolean(existingUser)

    const targetUser = existingUser
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            firstName: firstName || existingUser.firstName,
            lastName: lastName || existingUser.lastName,
            phone: contactData.phone || existingUser.phone,
            company: parentOrg.company || existingUser.company,
            role: 'CUSTOMER',
            notificationPreferences: {
              contactRole: organizationRole,
              isContactUser: true,
              isPrimaryContact: contactData.isPrimary || false,
              contactTitle: contactData.title || 'Contact',
            } as any,
          }
        })
      : await prisma.user.create({
          data: {
            email: String(contactData.email).toLowerCase(),
            firstName: firstName,
            lastName: lastName,
            company: parentOrg.company,
            role: 'CUSTOMER',
            phone: contactData.phone || '',
            passwordHash: 'temp_password_hash', // In real app, generate proper hash
            notificationPreferences: {
              contactRole: organizationRole,
              isContactUser: true,
              isPrimaryContact: contactData.isPrimary || false,
              contactTitle: contactData.title || 'Contact',
            } as any,
          }
        })

    // Ensure contact is linked to the customer's organization (current schema)
    let organization = await (prisma as any).organization.findFirst({
      where: { primaryUserId: customerId },
      select: { id: true, primaryUserId: true }
    })

    // Backfill safety: if org doesn't exist yet for this customer, create it
    if (!organization) {
      organization = await (prisma as any).organization.create({
        data: {
          name: parentOrg.company || `Organization ${customerId}`,
          primaryUserId: customerId,
        },
        select: { id: true, primaryUserId: true }
      })

      await (prisma as any).organizationMembership.create({
        data: {
          organizationId: organization.id,
          userId: customerId,
          role: 'OWNER'
        }
      })
    }

    await (prisma as any).organizationMembership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: targetUser.id
        }
      },
      update: { role: organizationRole },
      create: {
        organizationId: organization.id,
        userId: targetUser.id,
        role: organizationRole,
        // Keep "Give Access" flow for newly created contacts.
        // Existing users keep normal access behavior when linked.
        portalStatus: isExistingUser ? 'ACTIVE' : 'INACTIVE'
      }
    })

    // Note: Billing addresses are no longer stored for individual contacts
    // The company's primary address is used for billing purposes

    // Return in expected CustomerContact format
    return {
      id: targetUser.id.toString(),
      name: `${targetUser.firstName} ${targetUser.lastName}`,
      role: organizationRole,
      phone: targetUser.phone || '',
      email: targetUser.email,
      isPrimary: false,
      customerId: customerId,
      created_at: targetUser.createdAt.toISOString()
    }
  } catch (error) {
    console.error('Error adding organization user:', error)
    return null
  }
}

// Update customer contact
export async function updateCustomerContact(
  contactId: number,
  contactData: any,
  customerId: number
): Promise<CustomerContact | null> {
  try {
    // Split name into firstName and lastName
    const nameParts = contactData.name.trim().split(' ')
    const firstName = nameParts[0] || ''
    const lastName = nameParts.slice(1).join(' ') || ''

    // Map incoming role to contact role (admin or member only).
    // Again: do not write to `User.organizationRole` (does not exist).
    let organizationRole: 'ADMIN' | 'MEMBER' = 'MEMBER'
    if (contactData.role && String(contactData.role).toLowerCase().includes('admin')) {
      organizationRole = 'ADMIN'
    }

    // Update the organization user
    const updatedUser = await prisma.user.update({
      where: { id: contactId },
      data: {
        email: contactData.email,
        firstName: firstName,
        lastName: lastName,
        phone: contactData.phone || '',
        notificationPreferences: {
          // Persist contact role for UI display/notes.
          contactRole: organizationRole,
        } as any,
        updatedAt: new Date()
      }
    })

    // Keep organization membership role in sync with contact role
    const organization = await (prisma as any).organization.findFirst({
      where: { primaryUserId: customerId },
      select: { id: true }
    })
    if (organization) {
      await (prisma as any).organizationMembership.upsert({
        where: {
          organizationId_userId: {
            organizationId: organization.id,
            userId: contactId
          }
        },
        update: { role: organizationRole },
        create: {
          organizationId: organization.id,
          userId: contactId,
          role: organizationRole
        }
      })
    }

    // Return in expected CustomerContact format
    return {
      id: updatedUser.id.toString(),
      name: `${updatedUser.firstName} ${updatedUser.lastName}`,
      role: organizationRole,
      phone: updatedUser.phone || '',
      email: updatedUser.email,
      isPrimary: false,
      customerId,
      created_at: updatedUser.createdAt.toISOString()
    }
  } catch (error) {
    console.error('Error updating organization user:', error)
    return null
  }
}

// Get customer addresses
export async function getCustomerAddresses(customerId: number): Promise<CustomerAddress[]> {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: customerId },
      orderBy: { createdAt: 'desc' }
    })
    
    return addresses.map(address => ({
      id: address.id.toString(),
      label: address.name,
      address: address.address,
      isMain: address.isMain || false,
      customerId: customerId,
      created_at: address.createdAt.toISOString()
    }))
  } catch (error) {
    console.error('Error getting customer addresses:', error)
    return []
  }
}

// Add customer address
export async function addCustomerAddress(customerId: number, addressData: any): Promise<CustomerAddress | null> {
  try {
    // If this is being set as main, unset other main addresses
    if (addressData.isMain) {
      await prisma.address.updateMany({
        where: { userId: customerId, isMain: true },
        data: { isMain: false }
      })
    }
    
    const address = await prisma.address.create({
      data: {
        userId: customerId,
        name: addressData.label,
        address: addressData.address,
        isMain: addressData.isMain || false
      }
    })
    
    return {
      id: address.id.toString(),
      label: address.name,
      address: address.address,
      isMain: address.isMain || false,
      customerId: customerId,
      created_at: address.createdAt.toISOString()
    }
  } catch (error) {
    console.error('Error adding customer address:', error)
    return null
  }
}

// Get customer orders (includes orders from all users in the organization/customer)
export async function getCustomerOrders(customerId: number, options: {
  limit?: number
  offset?: number
  status?: string
  organizationId?: number
} = {}): Promise<CustomerOrder[]> {
  try {
    const organization = options.organizationId
      ? await prisma.organization.findUnique({
          where: { id: options.organizationId },
          select: {
            memberships: {
              select: { userId: true }
            }
          }
        })
      : await prisma.organization.findFirst({
          where: { primaryUserId: customerId },
          select: {
            memberships: {
              select: { userId: true }
            }
          }
        })

    const membershipUserIds = organization?.memberships?.map((m: any) => m.userId) || []
    const userIds = Array.from(new Set([customerId, ...membershipUserIds]))

    const whereClause: Prisma.OrderWhereInput = {
      deletedAt: null,
    }

    if (options.organizationId) {
      const organizationIds = await getRelatedOrganizationIds(options.organizationId)
      whereClause.OR = [
        { organizationId: { in: organizationIds } },
        { AND: [{ organizationId: null }, { userId: { in: userIds } }] },
      ]
    } else {
      whereClause.userId = { in: userIds }
    }
    
    if (options.status) {
      // Map status to order status enum values
      const statusMap: any = {
        'pending': 'PENDING',
        'processing': 'CONFIRMED',
        'shipped': 'IN_TRANSIT',
        'delivered': 'DELIVERED',
        'cancelled': 'CANCELLED'
      }
      whereClause.status = statusMap[options.status] || options.status
    }
    
    const orders = await prisma.order.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: options.limit || 20,
      skip: options.offset || 0,
      include: {
        quote: true,
        invoices: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })
    
    return orders.map(order => {
      // Map order status back to display format
      const statusMap: any = {
        'PENDING': 'pending',
        'CONFIRMED': 'processing',
        'IN_TRANSIT': 'shipped',
        'DELIVERED': 'delivered',
        'CANCELLED': 'cancelled'
      }
      
      // Calculate order amount with proper hierarchy of sources
      let totalAmount = 0
      
      if (order.customerPrice && parseFloat(order.customerPrice.toString()) > 0) {
        // Primary: Use customerPrice from Order
        totalAmount = parseFloat(order.customerPrice.toString())
      } else if (order.pricePerVehicle && parseFloat(order.pricePerVehicle.toString()) > 0) {
        // Secondary: Use pricePerVehicle from Order (for single vehicle orders)
        totalAmount = parseFloat(order.pricePerVehicle.toString())
      } else if (order.quote?.totalPrice && parseFloat(order.quote.totalPrice.toString()) > 0) {
        // Tertiary: Use totalPrice from associated Quote
        totalAmount = parseFloat(order.quote.totalPrice.toString())
      } else if (order.quote?.pricePerVehicle && parseFloat(order.quote.pricePerVehicle.toString()) > 0) {
        // Quaternary: Use pricePerVehicle from associated Quote
        totalAmount = parseFloat(order.quote.pricePerVehicle.toString())
      } else if (order.invoices && order.invoices.length > 0) {
        // Final fallback: Calculate from invoices (may not reflect actual order value)
        totalAmount = order.invoices.reduce((sum, invoice) => 
          sum + parseFloat(invoice.totalAmount.toString()), 0
        )
      }
      
      // Build route information
      let route = 'N/A'
      if (order.quote?.pickupCity && order.quote?.deliveryCity) {
        route = `${order.quote.pickupCity}, ${order.quote.pickupState} → ${order.quote.deliveryCity}, ${order.quote.deliveryState}`
      }
      
      // Build vehicle/order description with customer info
      let vehicleDescription = `Order ${order.orderId}`
      if (order.user && order.user.id !== customerId) {
        vehicleDescription += ` (${order.user.firstName} ${order.user.lastName})`
      }
      
      return {
        id: order.id,
        orderNumber: `ORD-${order.id.toString().padStart(6, '0')}`,
        date: order.createdAt.toISOString().split('T')[0],
        route: route,
        vehicle: vehicleDescription,
        total: Math.round(totalAmount),
        status: statusMap[order.status] || 'pending',
        items: 1, // Mock item count
        customerId: order.userId,
        customerName: `${order.user?.firstName} ${order.user?.lastName}`
      }
    })
  } catch (error) {
    console.error('Error getting customer orders:', error)
    return []
  }
}

// Get customer invoices
export async function getCustomerInvoices(customerId: number, options: {
  limit?: number
  offset?: number
  status?: string
} = {}): Promise<CustomerInvoice[]> {
  try {
    const whereClause: any = { customerId: customerId }
    if (options.status) {
      // Map status to invoice status enum values
      const statusMap: any = {
        'paid': 'PAID',
        'pending': 'PENDING',
        'overdue': 'OVERDUE',
        'cancelled': 'CANCELLED'
      }
      whereClause.status = statusMap[options.status] || options.status
    }
    
    const invoices = await prisma.invoice.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: options.limit || 20,
      skip: options.offset || 0
    })
    
    return invoices.map(invoice => {
      // Map invoice status back to display format
      const statusMap: any = {
        'PAID': 'paid',
        'PENDING': 'pending',
        'OVERDUE': 'overdue',
        'CANCELLED': 'cancelled'
      }
      
      // Calculate due date (30 days from invoice date)
      const dueDate = new Date(invoice.createdAt)
      dueDate.setDate(dueDate.getDate() + 30)
      
      return {
        id: invoice.id,
        invoiceNumber: `INV-${invoice.id.toString().padStart(6, '0')}`,
        date: invoice.createdAt.toISOString(),
        dueDate: dueDate.toISOString(),
        amount: Math.round(parseFloat(invoice.totalAmount.toString())),
        status: statusMap[invoice.status] || 'pending',
        customerId: customerId
      }
    })
  } catch (error) {
    console.error('Error getting customer invoices:', error)
    return []
  }
}

// Helper function to transform User to Customer with calculated metrics
async function transformUserToCustomer(user: any): Promise<Customer> {
  // Calculate total quotes
  const totalQuotes = user.quotes?.length || 0
  
  // Calculate total orders
  const totalOrders = user.orders?.length || 0
  
  // Calculate total spent from invoices
  let totalSpent = 0
  for (const invoice of user.invoices || []) {
    if (invoice.status === 'PAID') {
      totalSpent += parseFloat(invoice.totalAmount.toString())
    }
  }
  
  // Calculate average order value
  const avgOrderValue = totalOrders > 0 ? Math.round(totalSpent / totalOrders) : 0
  
  // Use DB status (User.status = CustomerStatus) when present; otherwise derive from activity
  const dbStatus = user.status && ['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(user.status)
    ? (user.status as string).toLowerCase() as 'active' | 'inactive' | 'suspended'
    : null
  let status: 'active' | 'inactive' | 'suspended'
  if (dbStatus) {
    status = dbStatus
  } else {
    const now = new Date()
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
    const hasRecentActivity = user.orders?.some((order: any) => new Date(order.createdAt) > threeMonthsAgo)
    const hasRecentQuotes = user.quotes?.some((quote: any) => new Date(quote.createdAt) > threeMonthsAgo)
    status = (hasRecentActivity || hasRecentQuotes || totalOrders > 0) ? 'active' : 'inactive'
  }
  
  // Determine customer type
  const customerType: 'individual' | 'business' = user.company && user.company.trim() !== '' ? 'business' : 'individual'
  
  // Get last order date
  const lastOrder = user.orders?.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
  const lastOrderDate = lastOrder ? lastOrder.createdAt.toISOString() : undefined

  // Derive a primary address for list view.
  // Priority: main Address row -> any Address row -> billingAddress JSON on user.
  let addressLine: string | undefined
  let city: string | undefined
  let state: string | undefined
  let zip: string | undefined
  const addresses = user.addresses || []
  if (addresses.length > 0) {
    const mainAddress = addresses.find((a: any) => a.isMain) || addresses[0]
    addressLine = mainAddress.address || undefined
    if (mainAddress.placeDetails) {
      city = mainAddress.placeDetails.city || undefined
      state = mainAddress.placeDetails.province || undefined
      zip = mainAddress.placeDetails.postalCode || undefined
    }
  } else if (user.billingAddress) {
    addressLine = user.billingAddress.address || undefined
    city = user.billingAddress.city || undefined
    state = user.billingAddress.province || undefined
    zip = user.billingAddress.postalCode || undefined
  }
  
  return {
    id: user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email,
    phone: user.phone ?? undefined,
    company: user.company,
    address: addressLine,
    city,
    state,
    zip,
    status,
    total_quotes: totalQuotes,
    total_orders: totalOrders,
    total_spent: Math.round(totalSpent),
    avg_order_value: avgOrderValue,
    last_order_date: lastOrderDate,
    created_at: user.createdAt.toISOString(),
    updated_at: user.updatedAt.toISOString(),
    customer_type: customerType
  }
}

/** One list row per org: metrics use quotes/orders/invoices tied to this organization only. */
async function transformOrgPrimaryUserToCustomer(
  org: {
    id: number
    name: string
    slug: string | null
    status: string
    createdAt: Date
    updatedAt: Date
  },
  user: any
): Promise<Customer> {
  const scoped = {
    ...user,
    quotes: (user.quotes || []).filter((q: any) => q.organizationId === org.id),
    orders: (user.orders || []).filter((o: any) => o.organizationId === org.id),
    invoices: (user.invoices || []).filter((inv: any) => inv.organizationId === org.id),
  }
  const base = await transformUserToCustomer(scoped)
  const orgSummary: CustomerOrganizationSummary = {
    id: org.id,
    name: org.name,
    slug: org.slug,
    status: String(org.status).toLowerCase(),
    created_at: org.createdAt.toISOString(),
    updated_at: org.updatedAt.toISOString(),
  }
  const primaryUserSummary: CustomerPrimaryUserSummary = {
    id: user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email,
    phone: user.phone ?? undefined,
    company: user.company,
  }
  return {
    ...base,
    organization_id: org.id,
    organization_name: org.name,
    organization: orgSummary,
    primary_user: primaryUserSummary,
    created_at: org.createdAt.toISOString(),
    updated_at: org.updatedAt.toISOString(),
  }
}