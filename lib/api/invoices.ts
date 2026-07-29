// Frontend API utility functions for invoices
export interface Invoice {
  id: number
  invoice_id: string
  invoiceId: string
  order_id: number
  orderId: number
  user_id: number
  userId: number
  status: string
  issue_date: string
  due_date: string
  paid_date?: string
  subtotal: number
  tax_rate: number
  tax_amount: number
  total_amount: number
  payment_method?: string
  payment_reference?: string
  terms?: string
  notes?: string
  zohoInvoiceId?: string | null
  created_at: string
  updated_at: string
  createdAt?: string
  updatedAt?: string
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
      pickupZip: string
      deliveryAddress: string
      deliveryCity: string
      deliveryState: string
      deliveryZip: string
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
    phone?: string
    billing_address?: {
      street?: string
      city?: string
      province?: string
      postal_code?: string
      country?: string
    }
  }
  // Company/From fields
  fromCompanyName?: string
  fromStreetAddress?: string
  fromCity?: string
  fromProvince?: string
  fromPostalCode?: string
  fromCountry?: string
  fromPhone?: string
  fromEmail?: string
  fromTaxId?: string
  // Additional fields from API response
  gst_rate?: number
  gst_amount?: number
  pst_rate?: number
  pst_amount?: number
  // User data from API response
  // Organization scope (used for admin customer detail linking)
  organizationId?: number
  organization_id?: number
  user?: {
    id: number
    firstName: string
    lastName: string
    email: string
    phone: string
    company: string
    billingAddress?: {
      fullName: string
      address: string
      city: string
      province: string
      postalCode: string
      country: string
    }
  }
}

export interface InvoiceLineItem {
  id: number
  invoice_id: number
  description: string
  quantity: number
  unit_price: number
  total_price: number
  created_at: string
}

export async function getInvoices(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
    organizationId?: string
  }
): Promise<{ invoices: Invoice[]; total: number }> {
  try {
    const params = new URLSearchParams({
      user_id: userId.toString()
    })
    if (options?.organizationId) params.append('organization_id', options.organizationId)
    
    if (status) {
      params.append('status', status)
    }
    
    if (options?.limit) {
      params.append('limit', options.limit.toString())
    }
    
    if (options?.offset) {
      params.append('offset', options.offset.toString())
    }
    
    if (options?.search) {
      params.append('search', options.search)
    }
    
    const response = await fetch(`/api/invoices?${params}`, {
      credentials: 'include',
      cache: 'no-store'
    })
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch invoices')
    }
    
    return {
      invoices: result.invoices || [],
      total: result.total || result.invoices?.length || 0
    }
  } catch (error) {
    console.error('Error fetching invoices:', error)
    return { invoices: [], total: 0 }
  }
}

export async function getInvoiceSummary(userId: number, organizationId?: string) {
  try {
    const params = new URLSearchParams({
      user_id: userId.toString(),
      summary: 'true'
    })
    if (organizationId) params.append('organization_id', organizationId)
    
    const response = await fetch(`/api/invoices?${params}`, {
      credentials: 'include',
      cache: 'no-store'
    })
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch invoice summary')
    }
    
    return result.summary
  } catch (error) {
    console.error('Error fetching invoice summary:', error)
    return {
      total_invoices: 0,
      unpaid_invoices: 0,
      paid_invoices: 0,
      overdue_invoices: 0,
      total_amount: 0,
      unpaid_amount: 0,
      overdue_amount: 0
    }
  }
}

export async function getInvoiceById(invoiceId: string, options?: { status?: string }): Promise<Invoice | null> {
  try {
    const qs = options?.status ? `?status=${encodeURIComponent(options.status)}` : ''
    const response = await fetch(`/api/invoices/${invoiceId}${qs}`)
    const result = await response.json()
    
    if (!response.ok) {
      if (response.status === 404) {
        return null
      }
      throw new Error(result.error || 'Failed to fetch invoice')
    }
    
    return result.invoice
  } catch (error) {
    console.error('Error fetching invoice:', error)
    return null
  }
}

export async function updateInvoiceStatus(
  invoiceId: string,
  updateData: {
    status?: string
    payment_data?: {
      payment_method?: string
      payment_reference?: string
      paid_date?: string
    }
  }
): Promise<Invoice | null> {
  try {
    const response = await fetch(`/api/invoices/${invoiceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update invoice')
    }
    
    return result.invoice
  } catch (error) {
    console.error('Error updating invoice:', error)
    return null
  }
}

// Admin-specific functions
export async function getAllInvoices(filters?: {
  status?: string
  search?: string
  customer?: string
  start_date?: string
  end_date?: string
  limit?: number
  offset?: number
  sort_by?: string
  sort_order?: string
}): Promise<{
  invoices: Invoice[]
  total: number
  statusCounts?: Record<string, number>
  customerOptions?: string[]
}> {
  try {
    const params = new URLSearchParams()
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })
    }
    
    const response = await fetch(`/api/admin/invoices?${params}`)
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch invoices')
    }
    
    return {
      invoices: result.invoices || [],
      total: result.total || 0,
      statusCounts: result.statusCounts || undefined,
      customerOptions: result.customerOptions || undefined,
    }
  } catch (error) {
    console.error('Error fetching all invoices:', error)
    return { invoices: [], total: 0, statusCounts: undefined, customerOptions: undefined }
  }
}

export async function getInvoiceStats() {
  try {
    const response = await fetch('/api/admin/invoices?stats=true')
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch invoice stats')
    }
    
    return result.stats
  } catch (error) {
    console.error('Error fetching invoice stats:', error)
    return {
      total_invoices: 0,
      unpaid_invoices: 0,
      paid_invoices: 0,
      overdue_invoices: 0,
      processing_invoices: 0,
      cancelled_invoices: 0,
      invoices_this_month: 0,
      total_revenue: 0,
      unpaid_amount: 0,
      this_month_revenue: 0,
      collection_rate: 0
    }
  }
}

export async function bulkUpdateInvoiceStatus(
  invoiceIds: number[],
  status: string
): Promise<{ success: boolean; updated_count: number }> {
  try {
    const response = await fetch('/api/admin/invoices', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'bulk_update_status',
        invoice_ids: invoiceIds,
        status
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to bulk update invoices')
    }
    
    return {
      success: result.success,
      updated_count: result.updated_count
    }
  } catch (error) {
    console.error('Error bulk updating invoices:', error)
    return { success: false, updated_count: 0 }
  }
}

export async function exportInvoicesData(filters?: {
  status?: string
  search?: string
  start_date?: string
  end_date?: string
}): Promise<any[]> {
  try {
    const params = new URLSearchParams({
      export: 'true'
    })
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })
    }
    
    const response = await fetch(`/api/admin/invoices?${params}`)
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to export invoices')
    }
    
    return result.data || []
  } catch (error) {
    console.error('Error exporting invoices:', error)
    return []
  }
}

export async function markOverdueInvoices(): Promise<{ success: boolean; count: number }> {
  try {
    const response = await fetch('/api/admin/invoices?mark_overdue=true')
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to mark overdue invoices')
    }
    
    return {
      success: result.success,
      count: result.count || 0
    }
  } catch (error) {
    console.error('Error marking overdue invoices:', error)
    return { success: false, count: 0 }
  }
}

// Enhanced invoice update functions for section editing

export async function updateInvoiceDetails(
  invoiceId: string,
  updateData: {
    issue_date?: string
    due_date?: string
    subtotal?: number
    tax_rate?: number
    tax_amount?: number
    gst_rate?: number
    gst_amount?: number
    pst_rate?: number
    pst_amount?: number
    total_amount?: number
    terms?: string
    notes?: string
  }
): Promise<Invoice | null> {
  try {
    const response = await fetch(`/api/invoices/${invoiceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_details',
        ...updateData
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update invoice details')
    }
    
    return result.invoice
  } catch (error) {
    console.error('Error updating invoice details:', error)
    return null
  }
}

export async function updateCustomerInfo(
  invoiceId: string,
  customerData: {
    first_name?: string
    last_name?: string
    email?: string
    company?: string
    billing_address?: {
      street?: string
      city?: string
      province?: string
      postal_code?: string
      country?: string
    }
    phone?: string
  }
): Promise<Invoice | null> {
  try {
    const response = await fetch(`/api/invoices/${invoiceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_customer',
        customer_data: customerData
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update customer information')
    }
    
    return result.invoice
  } catch (error) {
    console.error('Error updating customer information:', error)
    return null
  }
}

export async function updateLineItems(
  invoiceId: string,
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
    const response = await fetch(`/api/invoices/${invoiceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_line_items',
        line_items: lineItems
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update line items')
    }
    
    return result.invoice
  } catch (error) {
    console.error('Error updating line items:', error)
    return null
  }
}

export async function updateInvoiceTerms(
  invoiceId: string,
  terms: string[]
): Promise<Invoice | null> {
  try {
    const response = await fetch(`/api/invoices/${invoiceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_terms',
        terms: terms
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update terms')
    }
    
    return result.invoice
  } catch (error) {
    console.error('Error updating terms:', error)
    return null
  }
}