// API Types for Carriers Admin Panel

export interface CarrierContact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  mobile?: string
  type: 'primary' | 'dispatch' | 'accounting' | 'emergency'
  notes?: string
}

export interface CarrierInsurance {
  liability: string
  cargo: string
  auto: string
  expiry: string
  company?: string
}

export interface Carrier {
  id: string
  name: string
  dot_number: string
  mc_number: string
  business_type?: string
  year_established?: number
  website?: string
  
  // Contact & Address
  contact_info: {
    name: string
    email: string
    phone: string
    mobile?: string
    title?: string
    address: string
    city: string
    province: string
    postal_code: string
    country: string
  }
  
  // Additional contacts
  contacts: CarrierContact[]
  
  // Performance metrics
  rating: number
  performance_score: number
  total_loads: number
  active_loads: number
  available_capacity: number
  on_time_rate: number
  damage_claim_rate: number
  avg_response_time: number
  
  // Equipment & Coverage
  equipment_types: string[]
  coverage_areas: string[]
  capacity: number
  specialties: string[]
  certifications: string[]
  
  // Insurance & Compliance
  insurance: CarrierInsurance
  
  // Financial
  payment_terms: string
  credit_score: string
  rate_per_mile?: number
  
  // Status & Flags
  status: 'active' | 'inactive' | 'pending' | 'suspended'
  preferred: boolean
  verified: boolean
  
  // Dates
  joined_date: string
  last_load_date?: string
  created_at: string
  updated_at: string
  
  // Notes
  notes?: string
}

export interface CarrierStats {
  total_carriers: number
  active_carriers: number
  inactive_carriers: number
  pending_carriers: number
  suspended_carriers: number
  preferred_carriers: number
  verified_carriers: number
  avg_performance_score: number
  total_active_loads: number
  total_available_capacity: number
  carriers_added_this_month: number
}

export interface CreateCarrierRequest {
  // Company Information
  name: string
  dot_number: string
  mc_number: string
  business_type?: string
  year_established?: number
  website?: string
  
  // Primary Contact & Address
  contact_name: string
  contact_title?: string
  contact_email: string
  contact_phone: string
  contact_mobile?: string
  street_address: string
  city: string
  province: string
  postal_code: string
  country?: string
  
  // Equipment & Coverage
  equipment_types?: string[]
  coverage_areas?: string[]
  capacity?: number
  specialties?: string[]
  
  // Insurance
  insurance_company?: string
  liability_coverage?: string
  cargo_coverage?: string
  auto_coverage?: string
  insurance_expiry: string
  
  // Financial
  payment_terms: string
  credit_score?: string
  rate_per_mile?: number
  
  // Status
  status?: 'active' | 'inactive' | 'pending'
  preferred?: boolean
  verified?: boolean
  
  // Notes
  notes?: string
}

export interface UpdateCarrierRequest extends Partial<CreateCarrierRequest> {
  // Can include any subset of carrier fields for partial updates
}

export interface CarrierFilters {
  status?: string
  equipment_type?: string
  coverage_area?: string
  performance_level?: 'high' | 'medium' | 'low'
  preferred?: boolean
  verified?: boolean
  search?: string
  sort_by?: 'name' | 'rating' | 'performance_score' | 'total_loads' | 'last_active' | 'created_at'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface BulkUpdateRequest {
  action: 'bulk_update_status'
  carrier_ids: string[]
  status: 'active' | 'inactive' | 'pending' | 'suspended'
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface CarrierListResponse extends ApiResponse {
  carriers: Carrier[]
  total: number
  filters: CarrierFilters
}

export interface CarrierDetailResponse extends ApiResponse {
  carrier: Carrier
}

export interface CarrierStatsResponse extends ApiResponse {
  stats: CarrierStats
}

export interface CreateCarrierResponse extends ApiResponse {
  carrier: Carrier
}

export interface UpdateCarrierResponse extends ApiResponse {
  carrier: Carrier
}

export interface BulkUpdateResponse extends ApiResponse {
  updated_count: number
}

export interface ValidationError {
  field: string
  message: string
}

export interface ErrorResponse extends ApiResponse {
  success: false
  error: string
  validation_errors?: ValidationError[]
  missing_fields?: string[]
}

// API Endpoints
export const CARRIER_ENDPOINTS = {
  // GET /api/admin/carriers - List carriers with filters
  LIST: '/api/admin/carriers',
  
  // GET /api/admin/carriers?stats=true - Get carrier statistics
  STATS: '/api/admin/carriers?stats=true',
  
  // POST /api/admin/carriers - Create new carrier
  CREATE: '/api/admin/carriers',
  
  // GET /api/admin/carriers/[id] - Get carrier by ID
  DETAIL: (id: string) => `/api/admin/carriers/${id}`,
  
  // PUT /api/admin/carriers/[id] - Full update carrier
  UPDATE: (id: string) => `/api/admin/carriers/${id}`,
  
  // PATCH /api/admin/carriers/[id] - Partial update carrier
  PATCH: (id: string) => `/api/admin/carriers/${id}`,
  
  // DELETE /api/admin/carriers/[id] - Delete carrier
  DELETE: (id: string) => `/api/admin/carriers/${id}`,
  
  // PATCH /api/admin/carriers - Bulk operations
  BULK: '/api/admin/carriers'
} as const

// Query parameter builders
export function buildCarrierQuery(filters: CarrierFilters): string {
  const params = new URLSearchParams()
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value.toString())
    }
  })
  
  return params.toString()
}

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500
} as const

// Validation Rules
export const VALIDATION_RULES = {
  DOT_NUMBER: /^(DOT)?[\d]{6,8}$/i,
  MC_NUMBER: /^(MC-?)?[\d]{6,7}$/i,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^[\+]?[(]?[\d\s\(\)\-\.]{10,}$/,
  CANADIAN_POSTAL: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
  US_ZIP: /^\d{5}(-\d{4})?$/
} as const

// Default Values
export const DEFAULTS = {
  COUNTRY: 'Canada',
  STATUS: 'pending' as const,
  PAYMENT_TERMS: 'Net 30',
  PREFERRED: false,
  VERIFIED: false,
  EQUIPMENT_TYPES: [] as string[],
  COVERAGE_AREAS: [] as string[],
  SPECIALTIES: [] as string[],
  CERTIFICATIONS: ['DOT Compliant'] as string[]
} as const

// Form Field Configurations
export const FIELD_CONFIG = {
  REQUIRED: [
    'name',
    'dot_number', 
    'mc_number',
    'contact_name',
    'contact_email',
    'contact_phone',
    'street_address',
    'city',
    'province',
    'postal_code',
    'insurance_expiry',
    'payment_terms'
  ],
  
  STATUS_OPTIONS: [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'pending', label: 'Pending' },
    { value: 'suspended', label: 'Suspended' }
  ],
  
  PAYMENT_TERMS_OPTIONS: [
    'Net 15',
    'Net 30', 
    'Net 45',
    'Net 60',
    'COD',
    'Prepaid'
  ],
  
  CREDIT_SCORE_OPTIONS: [
    'A+', 'A', 'A-',
    'B+', 'B', 'B-', 
    'C+', 'C', 'C-',
    'D', 'Unrated'
  ],
  
  BUSINESS_TYPES: [
    'Corporation',
    'Partnership', 
    'Sole Proprietorship',
    'Limited Liability Company'
  ],
  
  CANADIAN_PROVINCES: [
    'Alberta',
    'British Columbia', 
    'Manitoba',
    'New Brunswick',
    'Newfoundland and Labrador',
    'Northwest Territories',
    'Nova Scotia',
    'Nunavut',
    'Ontario',
    'Prince Edward Island',
    'Quebec',
    'Saskatchewan',
    'Yukon'
  ]
} as const