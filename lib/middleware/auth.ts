import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    id: string
    email: string
    firstName: string
    lastName: string
    company: string
    role: 'customer' | 'admin'
  }
}

// Admin authentication middleware
export async function requireAdmin(request: NextRequest): Promise<NextResponse | null> {
  try {
    const { user } = await getAuth()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }
    
    // Add user to request context (for route handlers that use this)
    ;(request as AuthenticatedRequest).user = user
    
    return null // No error response means authentication passed
  } catch (error) {
    console.error('Auth middleware error:', error)
    return NextResponse.json(
      { error: 'Authentication error' },
      { status: 500 }
    )
  }
}

// General authentication middleware
export async function requireAuth(request: NextRequest): Promise<NextResponse | null> {
  try {
    const { user } = await getAuth()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    // Add user to request context
    ;(request as AuthenticatedRequest).user = user
    
    return null
  } catch (error) {
    console.error('Auth middleware error:', error)
    return NextResponse.json(
      { error: 'Authentication error' },
      { status: 500 }
    )
  }
}

// Validation helpers
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validatePhone(phone: string): boolean {
  // Basic phone validation - accepts various formats
  const phoneRegex = /^[\+]?[(]?[\d\s\(\)\-\.]{10,}$/
  return phoneRegex.test(phone.replace(/\s/g, ''))
}

export function validatePostalCode(postalCode: string, country: string = 'Canada'): boolean {
  if (country === 'Canada') {
    // Canadian postal code format: A1A 1A1
    const canadianRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/
    return canadianRegex.test(postalCode)
  } else if (country === 'United States') {
    // US ZIP code format: 12345 or 12345-6789
    const usRegex = /^\d{5}(-\d{4})?$/
    return usRegex.test(postalCode)
  }
  
  // Generic validation for other countries
  return postalCode.length >= 3 && postalCode.length <= 10
}

export function validateDOTNumber(dotNumber: string): boolean {
  // DOT number should be 6-8 digits, optionally with "DOT" prefix
  const dotRegex = /^(DOT)?[\d]{6,8}$/i
  return dotRegex.test(dotNumber)
}

export function validateMCNumber(mcNumber: string): boolean {
  // MC number should be 6-7 digits, optionally with "MC" or "MC-" prefix
  const mcRegex = /^(MC-?)?[\d]{6,7}$/i
  return mcRegex.test(mcNumber)
}

// Request validation for carrier data
export function validateCarrierData(data: any): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  // Required fields
  if (!data.name?.trim()) errors.push('Company name is required')
  if (!data.dot_number?.trim()) errors.push('DOT number is required')
  if (!data.mc_number?.trim()) errors.push('MC number is required')
  if (!data.contact_name?.trim()) errors.push('Primary contact name is required')
  if (!data.contact_email?.trim()) errors.push('Primary contact email is required')
  if (!data.contact_phone?.trim()) errors.push('Primary contact phone is required')
  if (!data.street_address?.trim()) errors.push('Street address is required')
  if (!data.city?.trim()) errors.push('City is required')
  if (!data.province?.trim()) errors.push('Province is required')
  if (!data.postal_code?.trim()) errors.push('Postal code is required')
  if (!data.insurance_expiry?.trim()) errors.push('Insurance expiry date is required')
  if (!data.payment_terms?.trim()) errors.push('Payment terms are required')
  
  // Format validations
  if (data.contact_email && !validateEmail(data.contact_email)) {
    errors.push('Invalid email format')
  }
  
  if (data.contact_phone && !validatePhone(data.contact_phone)) {
    errors.push('Invalid phone format')
  }
  
  if (data.contact_mobile && !validatePhone(data.contact_mobile)) {
    errors.push('Invalid mobile phone format')
  }
  
  if (data.postal_code && data.country && !validatePostalCode(data.postal_code, data.country)) {
    errors.push('Invalid postal code format')
  }
  
  if (data.dot_number && !validateDOTNumber(data.dot_number)) {
    errors.push('Invalid DOT number format')
  }
  
  if (data.mc_number && !validateMCNumber(data.mc_number)) {
    errors.push('Invalid MC number format')
  }
  
  // Business rules
  if (data.status && !['active', 'inactive', 'pending', 'suspended'].includes(data.status)) {
    errors.push('Invalid status')
  }
  
  if (data.year_established && (data.year_established < 1900 || data.year_established > new Date().getFullYear())) {
    errors.push('Invalid year established')
  }
  
  if (data.capacity && (isNaN(data.capacity) || data.capacity < 0)) {
    errors.push('Capacity must be a positive number')
  }
  
  if (data.rate_per_mile && (isNaN(data.rate_per_mile) || data.rate_per_mile < 0)) {
    errors.push('Rate per mile must be a positive number')
  }
  
  // Date validations
  if (data.insurance_expiry) {
    const expiryDate = new Date(data.insurance_expiry)
    if (isNaN(expiryDate.getTime())) {
      errors.push('Invalid insurance expiry date')
    } else if (expiryDate < new Date()) {
      errors.push('Insurance expiry date cannot be in the past')
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

// Sanitize input data
export function sanitizeCarrierData(data: any): any {
  return {
    // String fields - trim whitespace and handle empty strings
    name: data.name?.trim() || '',
    dot_number: data.dot_number?.trim() || '',
    mc_number: data.mc_number?.trim() || '',
    business_type: data.business_type?.trim() || '',
    website: data.website?.trim() || '',
    
    // Contact fields
    contact_name: data.contact_name?.trim() || '',
    contact_title: data.contact_title?.trim() || '',
    contact_email: data.contact_email?.trim().toLowerCase() || '',
    contact_phone: data.contact_phone?.trim() || '',
    contact_mobile: data.contact_mobile?.trim() || '',
    
    // Address fields
    street_address: data.street_address?.trim() || '',
    city: data.city?.trim() || '',
    province: data.province?.trim() || '',
    postal_code: data.postal_code?.trim().toUpperCase() || '',
    country: data.country?.trim() || 'Canada',
    
    // Arrays - ensure they are arrays and filter out empty values
    equipment_types: Array.isArray(data.equipment_types) 
      ? data.equipment_types.filter(Boolean).map((item: string) => item.trim())
      : [],
    coverage_areas: Array.isArray(data.coverage_areas)
      ? data.coverage_areas.filter(Boolean).map((item: string) => item.trim())
      : [],
    specialties: Array.isArray(data.specialties)
      ? data.specialties.filter(Boolean).map((item: string) => item.trim())
      : [],
    
    // Insurance fields
    insurance_company: data.insurance_company?.trim() || '',
    liability_coverage: data.liability_coverage?.trim() || '',
    cargo_coverage: data.cargo_coverage?.trim() || '',
    auto_coverage: data.auto_coverage?.trim() || '',
    insurance_expiry: data.insurance_expiry?.trim() || '',
    
    // Financial fields
    payment_terms: data.payment_terms?.trim() || 'Net 30',
    credit_score: data.credit_score?.trim() || '',
    
    // Numeric fields
    year_established: data.year_established ? parseInt(data.year_established) : undefined,
    capacity: data.capacity ? parseInt(data.capacity) : undefined,
    rate_per_mile: data.rate_per_mile ? parseFloat(data.rate_per_mile) : undefined,
    
    // Status and flags
    status: data.status?.trim().toLowerCase() || 'pending',
    preferred: Boolean(data.preferred),
    verified: Boolean(data.verified),
    
    // Notes
    notes: data.notes?.trim() || ''
  }
}