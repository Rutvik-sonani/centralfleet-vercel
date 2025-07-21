// Contact Type Definitions

export interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  mobile?: string
  isPrimary: boolean
  type: 'primary' | 'secondary'
  notes?: string
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ContactFormData {
  name: string
  email: string
  phone?: string
  role?: string
  title?: string
  isPrimary?: boolean
  notes?: string
}

export interface CreateContactRequest {
  carrierId: string
  name: string
  title: string
  email: string
  phone?: string
  mobile?: string
  type: 'primary' | 'secondary'
  notes?: string
}

export interface UpdateContactRequest {
  name?: string
  title?: string
  email?: string
  phone?: string
  mobile?: string
  type?: 'primary' | 'secondary'
  notes?: string
}

export interface ContactListResponse {
  success: boolean
  contacts: Contact[]
  total: number
}

export interface ContactDetailResponse {
  success: boolean
  contact: Contact
}

export interface ContactCreateResponse {
  success: boolean
  message: string
  contact: Contact
}

export interface ContactUpdateResponse {
  success: boolean
  message: string
  contact: Contact
}

export interface ContactDeleteResponse {
  success: boolean
  message: string
}

export interface ContactSearchFilters {
  query?: string
  type?: 'primary' | 'secondary' | 'all'
  active?: boolean
}

export interface ContactValidationError {
  field: string
  message: string
}

export interface ContactValidationResult {
  isValid: boolean
  errors: ContactValidationError[]
}

// Contact API Endpoints
export const CONTACT_ENDPOINTS = {
  LIST: (carrierId: string) => `/api/admin/carriers/${carrierId}/contacts`,
  CREATE: (carrierId: string) => `/api/admin/carriers/${carrierId}/contacts`,
  DETAIL: (carrierId: string, contactId: string) => `/api/admin/carriers/${carrierId}/contacts/${contactId}`,
  UPDATE: (carrierId: string, contactId: string) => `/api/admin/carriers/${carrierId}/contacts/${contactId}`,
  DELETE: (carrierId: string, contactId: string) => `/api/admin/carriers/${carrierId}/contacts/${contactId}`
} as const

// Contact validation schemas
export const CONTACT_VALIDATION = {
  name: {
    required: true,
    minLength: 2,
    maxLength: 100
  },
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  phone: {
    required: false,
    pattern: /^[\+]?[(]?[\d\s\(\)\-\.]{10,}$/
  },
  title: {
    required: true,
    minLength: 2,
    maxLength: 50
  },
  notes: {
    required: false,
    maxLength: 500
  }
} as const

// Contact roles/titles
export const CONTACT_ROLES = [
  'Primary Contact',
  'Dispatch',
  'Accounting',
  'Operations',
  'Sales',
  'Driver',
  'Manager',
  'Owner',
  'Safety Manager',
  'Maintenance',
  'Customer Service'
] as const

export type ContactRole = typeof CONTACT_ROLES[number]

// Contact status types
export const CONTACT_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended'
} as const

export type ContactStatus = typeof CONTACT_STATUS[keyof typeof CONTACT_STATUS]