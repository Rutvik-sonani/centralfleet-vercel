// Quote API service functions for frontend

export interface QuoteFormData {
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

export interface Quote {
  id: number
  quote_id: string
  user_id: number
  status: 'requested' | 'sent' | 'accepted' | 'rejected' | 'cancelled' | 'CANCELLED'
  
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
  
  price_per_vehicle?: number
  total_price?: number
  valid_until?: string
  
  special_instructions?: string
  internal_notes?: string
  
  requested_at: string
  sent_at?: string
  responded_at?: string
  
  created_at: string
  updated_at: string
  
  vehicles?: QuoteVehicle[]
  attachments?: QuoteAttachment[]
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
  quote_id: number
  vin?: string
  year: number
  make: string
  model: string
  condition: 'running' | 'non-running'
  transport_type: 'open' | 'enclosed'
  created_at: string
}

export interface QuoteAttachment {
  id: number
  quote_id: number
  file_name: string
  file_path: string
  file_size?: number
  file_type?: string
  uploaded_by: number
  created_at: string
}

export interface QuoteSummary {
  pending_quotes: number
  ready_quotes: number
  total_value: number
  total_quotes: number
}

// Transform backend quote to frontend format
export function transformQuoteForUI(backendQuote: Quote) {
  console.log('🔍 [transformQuoteForUI] Input backend quote status:', backendQuote.status)
  const uiStatus = mapBackendStatusToUI(backendQuote.status)
  const statusLabel = getStatusLabel(backendQuote.status)
  console.log('🔍 [transformQuoteForUI] Mapped UI status:', uiStatus, 'Label:', statusLabel)
  
  return {
    id: backendQuote.quote_id,
    route: {
      from: `${backendQuote.pickup_city}, ${backendQuote.pickup_state}`,
      to: `${backendQuote.delivery_city}, ${backendQuote.delivery_state}`,
      pickup: {
        address: backendQuote.pickup_address,
        date: backendQuote.pickup_date || '',
        contact: backendQuote.pickup_contact_name || '',
        phone: backendQuote.pickup_contact_phone || '',
        notes: backendQuote.pickup_instructions || 'No notes'
      },
      delivery: {
        address: backendQuote.delivery_address,
        date: backendQuote.delivery_date || '',
        contact: backendQuote.delivery_contact_name || '',
        phone: backendQuote.delivery_contact_phone || '',
        notes: backendQuote.delivery_instructions || 'No notes'
      },
      pickupAddress: backendQuote.pickup_address || '',
      pickupCity: backendQuote.pickup_city || '',
      pickupState: backendQuote.pickup_state || '',
      pickupZip: backendQuote.pickup_zip || '',
      deliveryAddress: backendQuote.delivery_address || '',
      deliveryCity: backendQuote.delivery_city || '',
      deliveryState: backendQuote.delivery_state || '',
      deliveryZip: backendQuote.delivery_zip || ''
    },
    vehicles: (backendQuote.vehicles || []).map(v => ({
      id: v.id.toString(),
      year: v.year.toString(),
      make: v.make,
      model: v.model,
      vin: v.vin || '',
      condition: v.condition,
      transportType: v.transport_type
    })),
    pricing: backendQuote.price_per_vehicle ? {
      pricePerVehicle: backendQuote.price_per_vehicle,
      totalPrice: backendQuote.total_price || 0,
      validUntil: backendQuote.valid_until || ''
    } : undefined,
    status: uiStatus,
    statusLabel: statusLabel,
    requestDate: backendQuote.requested_at,
    responseDate: backendQuote.sent_at,
    acceptedDate: backendQuote.status === 'accepted' ? backendQuote.responded_at : undefined,
    rejectedDate: (backendQuote.status === 'rejected' || backendQuote.status === 'cancelled' || backendQuote.status === 'CANCELLED') ? backendQuote.responded_at : undefined,
    attachments: (backendQuote.attachments || []).map(a => ({
      name: a.file_name,
      type: a.file_type || 'unknown',
      size: formatFileSize(a.file_size || 0)
    })),
    customer: backendQuote.customer,
    specialInstructions: backendQuote.special_instructions || 'No special instructions'
  }
}

function mapBackendStatusToUI(status: string): "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected" | "quote_cancelled" {
  const mapping: Record<string, "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected" | "quote_cancelled"> = {
    'requested': 'quote_requested',
    'sent': 'quote_sent', 
    'accepted': 'quote_accepted',
    'rejected': 'quote_rejected',
    'cancelled': 'quote_cancelled',
    'CANCELLED': 'quote_cancelled' // Handle uppercase from database
  }
  return mapping[status] || 'quote_requested'
}

function getStatusLabel(status: string) {
  const labels: Record<string, string> = {
    'requested': 'Requested',
    'sent': 'Sent',
    'accepted': 'Accepted', 
    'rejected': 'Rejected',
    'cancelled': 'Cancelled',
    'CANCELLED': 'Cancelled' // Handle uppercase from database
  }
  return labels[status] || status
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

// API functions
export async function createAdminQuote(data: any): Promise<Quote | null> {
  try {
    console.log('Frontend API: Sending admin quote creation request:', data)
    
    const response = await fetch('/api/admin/quotes/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    })
    
    console.log('Frontend API: Response status:', response.status)
    const result = await response.json()
    console.log('Frontend API: Response data:', result)
    
    if (!response.ok) {
      console.error('Failed to create admin quote:', result.error)
      throw new Error(result.error || `HTTP ${response.status}`)
    }
    
    return result.quote
  } catch (error) {
    console.error('Error creating admin quote:', error)
    throw error // Re-throw to let the caller handle it
  }
}

export async function createQuote(data: QuoteFormData): Promise<Quote | null> {
  try {
    console.log('Frontend API: Sending quote creation request:', data)
    
    const response = await fetch('/api/quotes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    })
    
    console.log('Frontend API: Response status:', response.status)
    const result = await response.json()
    console.log('Frontend API: Response data:', result)
    
    if (!response.ok) {
      console.error('Failed to create quote:', result.error)
      throw new Error(result.error || `HTTP ${response.status}`)
    }
    
    return result.quote
  } catch (error) {
    console.error('Error creating quote:', error)
    throw error // Re-throw to let the caller handle it
  }
}

export async function getQuotes(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
  }
): Promise<{ quotes: Quote[]; total: number }> {
  try {
    const params = new URLSearchParams({ user_id: userId.toString() })
    
    if (status && status !== 'all') {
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
    
    const response = await fetch(`/api/quotes?${params}`)
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to get quotes:', result.error)
      return { quotes: [], total: 0 }
    }
    
    return {
      quotes: result.quotes || [],
      total: result.total || result.quotes?.length || 0
    }
  } catch (error) {
    console.error('Error getting quotes:', error)
    return { quotes: [], total: 0 }
  }
}

export async function getQuote(id: string): Promise<Quote | null> {
  try {
    const response = await fetch(`/api/quotes/${id}`)
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to get quote:', result.error)
      return null
    }
    
    return result.quote
  } catch (error) {
    console.error('Error getting quote:', error)
    return null
  }
}

export async function updateQuoteStatus(
  id: number, 
  status: 'requested' | 'sent' | 'accepted' | 'rejected' | 'cancelled' | 'CANCELLED',
  pricing?: { price_per_vehicle?: number; total_price?: number; valid_until?: string }
): Promise<Quote | null> {
  try {
    const response = await fetch(`/api/quotes/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status, pricing })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to update quote:', result.error)
      return null
    }
    
    return result.quote
  } catch (error) {
    console.error('Error updating quote:', error)
    return null
  }
}

export async function acceptQuote(quoteId: string): Promise<Quote | null> {
  try {
    const response = await fetch(`/api/quotes/${quoteId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'accepted' })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to accept quote:', result.error)
      return null
    }
    
    return result.quote
  } catch (error) {
    console.error('Error accepting quote:', error)
    return null
  }
}

export async function rejectQuote(quoteId: string): Promise<Quote | null> {
  try {
    const response = await fetch(`/api/quotes/${quoteId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'rejected' })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to reject quote:', result.error)
      return null
    }
    
    return result.quote
  } catch (error) {
    console.error('Error rejecting quote:', error)
    return null
  }
}

export async function getQuoteSummary(userId: number): Promise<QuoteSummary | null> {
  try {
    const response = await fetch(`/api/quotes?user_id=${userId}&summary=true`)
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to get quote summary:', result.error)
      return null
    }
    
    return result.summary
  } catch (error) {
    console.error('Error getting quote summary:', error)
    return null
  }
}

export async function addQuoteAttachment(
  quoteId: number,
  data: {
    file_name: string
    file_path: string
    file_size?: number
    file_type?: string
    uploaded_by: number
  }
): Promise<QuoteAttachment | null> {
  try {
    const response = await fetch(`/api/quotes/${quoteId}/attachments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      console.error('Failed to add attachment:', result.error)
      return null
    }
    
    return result.attachment
  } catch (error) {
    console.error('Error adding attachment:', error)
    return null
  }
}