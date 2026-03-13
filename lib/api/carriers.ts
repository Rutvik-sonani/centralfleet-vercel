// API Client for Carriers
import { 
  Carrier, 
  CarrierStats, 
  CreateCarrierRequest, 
  UpdateCarrierRequest,
  CarrierFilters,
  BulkUpdateRequest,
  CarrierListResponse,
  CarrierDetailResponse,
  CarrierStatsResponse,
  CreateCarrierResponse,
  UpdateCarrierResponse,
  BulkUpdateResponse,
  CARRIER_ENDPOINTS,
  buildCarrierQuery
} from '@/types/api/carriers'

// Base API client configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || ''

interface RequestOptions {
  method?: string
  headers?: Record<string, string>
  body?: string
}

// Generic API request handler
async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...options.headers
  }
  
  const response = await fetch(url, {
    method: options.method || 'GET',
    headers: defaultHeaders,
    body: options.body,
    credentials: 'include' // Include cookies for authentication
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Network error' }))
    throw new Error(errorData.error || `HTTP ${response.status}`)
  }
  
  return response.json()
}

// Carrier API functions
export class CarrierAPI {
  
  /**
   * Get list of carriers with optional filters
   */
  static async getCarriers(filters: CarrierFilters = {}): Promise<CarrierListResponse> {
    const queryString = buildCarrierQuery(filters)
    const endpoint = queryString ? `${CARRIER_ENDPOINTS.LIST}?${queryString}` : CARRIER_ENDPOINTS.LIST
    
    return apiRequest<CarrierListResponse>(endpoint)
  }
  
  /**
   * Get carrier statistics. Pass filters to get counts that match current search/equipment/location etc. (status tab counts).
   */
  static async getCarrierStats(filters?: CarrierFilters): Promise<CarrierStatsResponse> {
    const query = filters && Object.keys(filters).length ? buildCarrierQuery(filters) : ''
    const url = query ? `${CARRIER_ENDPOINTS.STATS}&${query}` : CARRIER_ENDPOINTS.STATS
    return apiRequest<CarrierStatsResponse>(url)
  }
  
  /**
   * Get carrier by ID
   */
  static async getCarrier(carrierId: string): Promise<CarrierDetailResponse> {
    return apiRequest<CarrierDetailResponse>(CARRIER_ENDPOINTS.DETAIL(carrierId))
  }
  
  /**
   * Create new carrier
   */
  static async createCarrier(data: CreateCarrierRequest): Promise<CreateCarrierResponse> {
    return apiRequest<CreateCarrierResponse>(CARRIER_ENDPOINTS.CREATE, {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }
  
  /**
   * Update carrier (full update)
   */
  static async updateCarrier(carrierId: string, data: UpdateCarrierRequest): Promise<UpdateCarrierResponse> {
    return apiRequest<UpdateCarrierResponse>(CARRIER_ENDPOINTS.UPDATE(carrierId), {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }
  
  /**
   * Partially update carrier
   */
  static async patchCarrier(carrierId: string, data: Partial<UpdateCarrierRequest>): Promise<UpdateCarrierResponse> {
    return apiRequest<UpdateCarrierResponse>(CARRIER_ENDPOINTS.PATCH(carrierId), {
      method: 'PATCH',
      body: JSON.stringify(data)
    })
  }
  
  /**
   * Delete carrier
   */
  static async deleteCarrier(carrierId: string): Promise<{ success: boolean; message: string }> {
    return apiRequest(CARRIER_ENDPOINTS.DELETE(carrierId), {
      method: 'DELETE'
    })
  }
  
  /**
   * Bulk update carriers
   */
  static async bulkUpdateCarriers(data: BulkUpdateRequest): Promise<BulkUpdateResponse> {
    return apiRequest<BulkUpdateResponse>(CARRIER_ENDPOINTS.BULK, {
      method: 'PATCH',
      body: JSON.stringify(data)
    })
  }

  /**
   * Get all contacts for a carrier
   */
  static async getCarrierContacts(carrierId: string): Promise<{
    success: boolean
    contacts: any[]
    total: number
  }> {
    return apiRequest(`/api/admin/carriers/${carrierId}/contacts`)
  }

  /**
   * Add new contact to carrier
   */
  static async addCarrierContact(carrierId: string, contactData: {
    name: string
    email: string
    phone?: string
    role?: string
    isPrimary?: boolean
    notes?: string
  }): Promise<{
    success: boolean
    message: string
    contact: any
  }> {
    return apiRequest(`/api/admin/carriers/${carrierId}/contacts`, {
      method: 'POST',
      body: JSON.stringify(contactData)
    })
  }

  /**
   * Get specific contact for a carrier
   */
  static async getCarrierContact(carrierId: string, contactId: string): Promise<{
    success: boolean
    contact: any
  }> {
    return apiRequest(`/api/admin/carriers/${carrierId}/contacts/${contactId}`)
  }

  /**
   * Update specific contact for a carrier
   */
  static async updateCarrierContact(carrierId: string, contactId: string, contactData: {
    name?: string
    email?: string
    phone?: string
    role?: string
    isPrimary?: boolean
    notes?: string
  }): Promise<{
    success: boolean
    message: string
    contact: any
  }> {
    return apiRequest(`/api/admin/carriers/${carrierId}/contacts/${contactId}`, {
      method: 'PATCH',
      body: JSON.stringify(contactData)
    })
  }

  /**
   * Delete specific contact for a carrier
   */
  static async deleteCarrierContact(carrierId: string, contactId: string): Promise<{
    success: boolean
    message: string
  }> {
    return apiRequest(`/api/admin/carriers/${carrierId}/contacts/${contactId}`, {
      method: 'DELETE'
    })
  }

  /**
   * Get carrier quotes with filters
   */
  static async getCarrierQuotes(carrierId: string, filters: {
    status?: string
    start_date?: string
    end_date?: string
    sort_by?: string
    sort_order?: 'asc' | 'desc'
    limit?: number
    offset?: number
  } = {}): Promise<{
    success: boolean
    quotes: any[]
    total: number
    statistics: any
    filters: any
  }> {
    const queryString = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryString.append(key, value.toString())
      }
    })
    
    const endpoint = queryString.toString() 
      ? `/api/admin/carriers/${carrierId}/quotes?${queryString.toString()}`
      : `/api/admin/carriers/${carrierId}/quotes`
    
    return apiRequest(endpoint)
  }

  /**
   * Get carrier active loads with filters
   */
  static async getCarrierActiveLoads(carrierId: string, filters: {
    status?: string
    customer?: string
    route?: string
    start_date?: string
    end_date?: string
    sort_by?: string
    sort_order?: 'asc' | 'desc'
    limit?: number
    offset?: number
  } = {}): Promise<{
    success: boolean
    loads: any[]
    total: number
    statistics: any
    filters: any
  }> {
    const queryString = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryString.append(key, value.toString())
      }
    })
    
    const endpoint = queryString.toString() 
      ? `/api/admin/carriers/${carrierId}/loads?${queryString.toString()}`
      : `/api/admin/carriers/${carrierId}/loads`
    
    return apiRequest(endpoint)
  }

  /**
   * Get carrier performance data
   */
  static async getCarrierPerformance(carrierId: string, filters: {
    period?: 'monthly' | 'weekly' | 'daily'
    months?: number
    start_date?: string
    end_date?: string
    metric?: string
  } = {}): Promise<{
    success: boolean
    performance: any[]
    summary: any
    trends: any
    filters: any
  }> {
    const queryString = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryString.append(key, value.toString())
      }
    })
    
    const endpoint = queryString.toString() 
      ? `/api/admin/carriers/${carrierId}/performance?${queryString.toString()}`
      : `/api/admin/carriers/${carrierId}/performance`
    
    return apiRequest(endpoint)
  }

  /**
   * Get carrier by ID (admin endpoint)
   */
  static async getCarrierAdmin(carrierId: string): Promise<{
    success: boolean
    carrier: any
  }> {
    return apiRequest(`/api/admin/carriers/${carrierId}`)
  }
}

// React hooks for carrier data (if using React Query/SWR)
export const carrierQueries = {
  // Query keys for caching
  keys: {
    all: ['carriers'] as const,
    lists: () => [...carrierQueries.keys.all, 'list'] as const,
    list: (filters: CarrierFilters) => [...carrierQueries.keys.lists(), filters] as const,
    details: () => [...carrierQueries.keys.all, 'detail'] as const,
    detail: (id: string) => [...carrierQueries.keys.details(), id] as const,
    stats: () => [...carrierQueries.keys.all, 'stats'] as const,
  },
  
  // Query functions for React Query
  getCarriers: (filters: CarrierFilters = {}) => ({
    queryKey: carrierQueries.keys.list(filters),
    queryFn: () => CarrierAPI.getCarriers(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  }),
  
  getCarrier: (carrierId: string) => ({
    queryKey: carrierQueries.keys.detail(carrierId),
    queryFn: () => CarrierAPI.getCarrier(carrierId),
    staleTime: 10 * 60 * 1000, // 10 minutes
  }),
  
  getStats: () => ({
    queryKey: carrierQueries.keys.stats(),
    queryFn: () => CarrierAPI.getCarrierStats(),
    staleTime: 15 * 60 * 1000, // 15 minutes
  })
}

// Error handling utilities
export class CarrierAPIError extends Error {
  constructor(
    message: string,
    public status?: number,
    public validationErrors?: Array<{ field: string; message: string }>
  ) {
    super(message)
    this.name = 'CarrierAPIError'
  }
}

// Validation utilities
export function validateCarrierData(data: CreateCarrierRequest | UpdateCarrierRequest): {
  isValid: boolean
  errors: Array<{ field: string; message: string }>
} {
  const errors: Array<{ field: string; message: string }> = []
  
  // Required field validation for create requests
  if ('name' in data) {
    if (!data.name?.trim()) {
      errors.push({ field: 'name', message: 'Company name is required' })
    }
  }
  
  if ('dot_number' in data) {
    if (!data.dot_number?.trim()) {
      errors.push({ field: 'dot_number', message: 'DOT number is required' })
    }
  }
  
  if ('mc_number' in data) {
    if (!data.mc_number?.trim()) {
      errors.push({ field: 'mc_number', message: 'MC number is required' })
    }
  }
  
  // Email validation
  if (data.contact_email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.contact_email)) {
      errors.push({ field: 'contact_email', message: 'Invalid email format' })
    }
  }
  
  // Phone validation
  if (data.contact_phone) {
    const phoneRegex = /^[\+]?[(]?[\d\s\(\)\-\.]{10,}$/
    if (!phoneRegex.test(data.contact_phone)) {
      errors.push({ field: 'contact_phone', message: 'Invalid phone format' })
    }
  }
  
  // Date validation
  if (data.insurance_expiry) {
    const date = new Date(data.insurance_expiry)
    if (isNaN(date.getTime())) {
      errors.push({ field: 'insurance_expiry', message: 'Invalid date format' })
    } else if (date < new Date()) {
      errors.push({ field: 'insurance_expiry', message: 'Insurance expiry cannot be in the past' })
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

// Data transformation utilities
export function transformCarrierForAPI(formData: any): CreateCarrierRequest {
  return {
    name: formData.companyName || '',
    dot_number: formData.dotNumber || '',
    mc_number: formData.mcNumber || '',
    business_type: formData.businessType || '',
    year_established: formData.yearEstablished ? parseInt(formData.yearEstablished) : undefined,
    website: formData.website || '',
    
    contact_name: formData.contactName || '',
    contact_title: formData.contactTitle || '',
    contact_email: formData.contactEmail || '',
    contact_phone: formData.contactPhone || '',
    contact_mobile: formData.contactMobile || '',
    
    street_address: formData.streetAddress || '',
    city: formData.city || '',
    province: formData.province || '',
    postal_code: formData.postalCode || '',
    country: formData.country || 'Canada',
    
    equipment_types: formData.equipmentTypes || [],
    coverage_areas: formData.coverageAreas || [],
    capacity: formData.capacity ? parseInt(formData.capacity) : undefined,
    specialties: formData.specialties || [],
    
    insurance_company: formData.insuranceCompany || '',
    liability_coverage: formData.liabilityCoverage || '',
    cargo_coverage: formData.cargoCoverage || '',
    auto_coverage: formData.autoCoverage || '',
    insurance_expiry: formData.insuranceExpiry || '',
    
    payment_terms: formData.paymentTerms || 'Net 30',
    credit_score: formData.creditScore || '',
    rate_per_mile: formData.ratePerMile ? parseFloat(formData.ratePerMile) : undefined,
    
    status: formData.status || 'pending',
    preferred: formData.preferred || false,
    verified: formData.verified || false,
    
    notes: formData.notes || ''
  }
}

// URL utilities for navigation
export function getCarrierDetailUrl(carrierId: string): string {
  return `/admin/carriers/${carrierId}`
}

export function getCarrierEditUrl(carrierId: string): string {
  return `/admin/carriers/${carrierId}/edit`
}

export function getCarrierAddUrl(): string {
  return '/admin/carriers/add'
}

// Local storage utilities for form data persistence
export function saveCarrierFormData(data: any): void {
  try {
    localStorage.setItem('carrier-form-draft', JSON.stringify(data))
  } catch (error) {
    console.warn('Failed to save form data to localStorage:', error)
  }
}

export function loadCarrierFormData(): any {
  try {
    const saved = localStorage.getItem('carrier-form-draft')
    return saved ? JSON.parse(saved) : null
  } catch (error) {
    console.warn('Failed to load form data from localStorage:', error)
    return null
  }
}

export function clearCarrierFormData(): void {
  try {
    localStorage.removeItem('carrier-form-draft')
  } catch (error) {
    console.warn('Failed to clear form data from localStorage:', error)
  }
}