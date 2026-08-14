import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'

// Carrier interfaces matching the existing pattern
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

  // Pricing / Fuel surcharge
  fuel_surcharge_type?: 'NA' | 'PERCENTAGE_BASED' | 'INCLUDED_IN_BASE'
  fuel_surcharge?: number
  fuel_surcharge_effective_date?: string
  fuel_surcharge_notes?: string
  include_fuel_surcharge_in_base_price?: boolean
  last_pricing_updated_at?: string
  last_pricing_updated_by_name?: string
  
  // Status & Flags
  status: 'active' | 'inactive' | 'pending' | 'suspended'
  preferred: boolean
  verified: boolean
  
  // Dates
  joined_date: string
  last_load_date?: string
  last_quote_date?: string
  created_at: string
  updated_at: string
  
  // Notes
  notes?: string
}

export interface AdminCarrierFilters {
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

export interface CarrierStats {
  total_carriers: number
  active_carriers: number
  inactive_carriers: number
  pending_carriers: number
  suspended_carriers: number
  preferred_carriers: number
  verified_carriers: number
  avg_performance_score: number | null
  total_active_loads: number
  total_available_capacity: number
  carriers_added_this_month: number
}

export interface CreateCarrierData {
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
  country: string
  
  // Equipment & Coverage
  equipment_types: string[]
  coverage_areas: string[]
  capacity?: number
  specialties: string[]
  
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
  status: 'active' | 'inactive' | 'pending'
  preferred: boolean
  verified: boolean
  
  // Notes
  notes?: string
}

export interface UpdateCarrierData extends Partial<CreateCarrierData> {
  id: string
  address?: string // Combined address field from frontend
}

// Get all carriers with filters
export async function getAllCarriers(filters: AdminCarrierFilters = {}): Promise<{
  carriers: Carrier[]
  total: number
}> {
  try {
    const whereClause = buildCarrierWhereClause(filters, false) as Prisma.CarrierWhereInput

    // Add equipment/coverage/specialties/certifications partial match via raw SQL (Prisma array filters are exact-only)
    if (filters.search?.trim()) {
      const arrayMatchIds = await getCarrierIdsWithArrayFieldContaining(filters.search)
      if (arrayMatchIds.length > 0) {
        const orList = Array.isArray(whereClause.OR) ? whereClause.OR : []
        whereClause.OR = [...orList, { id: { in: arrayMatchIds } }]
      }
    }

    // Build order by clause
    const orderBy: any = {}
    const sortBy = filters.sort_by || 'createdAt'
    const sortOrder = filters.sort_order || 'desc'
    
    switch (sortBy) {
      case 'name':
        orderBy.name = sortOrder
        break
      case 'rating':
        orderBy.rating = sortOrder
        break
      case 'performance_score':
        orderBy.performanceScore = sortOrder
        break
      case 'total_loads':
        orderBy.totalLoads = sortOrder
        break
      case 'last_active':
        orderBy.lastLoadDate = sortOrder
        break
      case 'created_at':
      case 'createdAt':
        orderBy.createdAt = sortOrder
        break
      default:
        orderBy.createdAt = sortOrder
    }
    
    // Get total count
    const total = await prisma.carrier.count({ where: whereClause })
    
    // Get carriers with pagination
    const carriers = await prisma.carrier.findMany({
      where: whereClause,
      orderBy,
      take: filters.limit,
      skip: filters.offset
    })
    
    // Transform to frontend format with dynamic calculations
    const transformedCarriers = await Promise.all(
      carriers.map(async (carrier) => {
        // Calculate dynamic response time and last quote date
        const [avgResponseTime, lastQuoteDate] = await Promise.all([
          calculateCarrierResponseTime(carrier.id),
          getCarrierLastQuoteDate(carrier.id)
        ])
        
        // Update carrier with calculated values
        const carrierWithDynamicData = {
          ...carrier,
          avgResponseTime: Math.round(avgResponseTime * 10) / 10, // Round to 1 decimal place
          lastQuoteDate: lastQuoteDate
        }
        
        return transformCarrierToFrontend(carrierWithDynamicData, [])
      })
    )
    
    return { carriers: transformedCarriers, total }
  } catch (error) {
    console.error('Error getting all carriers:', error)
    return { carriers: [], total: 0 }
  }
}

// Get carrier by ID
export async function getCarrierById(carrierId: string): Promise<Carrier | null> {
  try {
    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId, deletedAt: null },
      include: {
        lastPricingUpdatedBy: { select: { firstName: true, lastName: true } }
      }
    })
    
    if (!carrier) {
      return null
    }

    // Load actual contacts from carrier_contacts table
    const contacts = await prisma.carrierContact.findMany({
      where: {
        carrierId: carrierId,
        status: 'ACTIVE'
      },
      orderBy: [
        { isPrimary: 'desc' }, // Primary contacts first
        { type: 'asc' },
        { name: 'asc' }
      ]
    })
    
    return transformCarrierToFrontend(carrier, contacts)
  } catch (error) {
    console.error('Error getting carrier by ID:', error)
    return null
  }
}

// Create new carrier
export async function createCarrier(data: CreateCarrierData): Promise<Carrier | null> {
  try {
    let zohoVendorId: string | null = null
    const isActiveOnCreate = (data.status || 'pending') === 'active'
    if (isActiveOnCreate) {
      try {
        const zohoVendor = await zohoBooksService.createVendorFromCarrier({
          name: data.name,
          contactName: data.contact_name,
          contactEmail: data.contact_email,
          contactPhone: data.contact_phone,
          streetAddress: data.street_address,
          city: data.city,
          province: data.province,
          postalCode: data.postal_code,
          country: data.country || 'Canada',
        })
        zohoVendorId = zohoVendor.vendorId
        console.log('Successfully created Zoho vendor for carrier:', zohoVendorId)
        await logZohoSyncEvent({
          entity: 'carrier_vendor_create',
          status: 'success',
          message: 'Carrier synced to Zoho vendor successfully',
          metadata: {
            carrierName: data.name,
            carrierEmail: data.contact_email,
            zohoVendorId,
            mode: 'create_on_active',
          },
        })
      } catch (zohoError) {
        console.error('Failed to create Zoho vendor for carrier (continuing):', zohoError)
        await logZohoSyncEvent({
          entity: 'carrier_vendor_create',
          status: 'error',
          message: 'Failed to sync carrier to Zoho vendor',
          metadata: {
            carrierName: data.name,
            carrierEmail: data.contact_email,
            mode: 'create_on_active',
            error: zohoError instanceof Error ? zohoError.message : String(zohoError),
          },
        })
      }
    }

    const carrierData = {
      id: `CAR-${Date.now()}`, // Generate unique ID
      name: data.name,
      dotNumber: data.dot_number,
      mcNumber: data.mc_number,
      businessType: data.business_type,
      yearEstablished: data.year_established,
      website: data.website,
      
      // Contact information
      contactName: data.contact_name,
      contactTitle: data.contact_title,
      contactEmail: data.contact_email,
      contactPhone: data.contact_phone,
      contactMobile: data.contact_mobile,
      streetAddress: data.street_address,
      city: data.city,
      province: data.province,
      postalCode: data.postal_code,
      country: data.country,
      
      // Equipment & Coverage (stored as JSON arrays)
      equipmentTypes: data.equipment_types,
      coverageAreas: data.coverage_areas,
      capacity: data.capacity || 0,
      specialties: data.specialties,
      
      // Insurance
      insuranceCompany: data.insurance_company,
      liabilityCoverage: data.liability_coverage,
      cargoCoverage: data.cargo_coverage,
      autoCoverage: data.auto_coverage,
      insuranceExpiry: new Date(data.insurance_expiry),
      
      // Financial
      paymentTerms: data.payment_terms,
      creditScore: data.credit_score,
      ratePerMile: data.rate_per_mile,
      
      // Status & flags
      status: data.status.toUpperCase() as any,
      preferred: data.preferred,
      verified: data.verified,
      
      // Initial metrics (will be updated by system)
      rating: 0,
      performanceScore: 0,
      totalLoads: 0,
      activeLoads: 0,
      availableCapacity: data.capacity || 0,
      onTimeRate: 0,
      damageClaimRate: 0,
      avgResponseTime: 0,
      certifications: ['DOT Compliant'], // Default certification
      
      // Notes
      notes: data.notes,
      carrierExternalId: zohoVendorId || undefined,
      
      // Dates
      joinedDate: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    const newCarrier = await prisma.carrier.create({
      data: carrierData
    })
    
    return transformCarrierToFrontend(newCarrier, [])
  } catch (error) {
    console.error('Error creating carrier:', error)
    const err = error instanceof Error ? error : new Error(String(error))
    console.error('Error details:', {
      message: err.message,
      stack: err.stack,
      data: data
    })
    return null
  }
}

// Update carrier
export async function updateCarrier(carrierId: string, data: Partial<UpdateCarrierData>): Promise<Carrier | null> {
  try {
    const currentCarrier = await prisma.carrier.findUnique({
      where: { id: carrierId },
      select: {
        id: true,
        name: true,
        contactName: true,
        contactEmail: true,
        contactPhone: true,
        streetAddress: true,
        city: true,
        province: true,
        postalCode: true,
        country: true,
        carrierExternalId: true,
        status: true,
      },
    })
    if (!currentCarrier) return null

    const updateData: any = {
      updatedAt: new Date()
    }
    
    // Map frontend fields to database fields
    if (data.name !== undefined) updateData.name = data.name
    if (data.dot_number !== undefined) updateData.dotNumber = data.dot_number
    if (data.mc_number !== undefined) updateData.mcNumber = data.mc_number
    if (data.business_type !== undefined) updateData.businessType = data.business_type
    if (data.year_established !== undefined) updateData.yearEstablished = data.year_established
    if (data.website !== undefined) updateData.website = data.website
    if (data.contact_name !== undefined) updateData.contactName = data.contact_name
    if (data.contact_title !== undefined) updateData.contactTitle = data.contact_title
    if (data.contact_email !== undefined) updateData.contactEmail = data.contact_email
    if (data.contact_phone !== undefined) updateData.contactPhone = data.contact_phone
    if (data.contact_mobile !== undefined) updateData.contactMobile = data.contact_mobile
    if (data.street_address !== undefined) updateData.streetAddress = data.street_address
    if (data.city !== undefined) updateData.city = data.city
    if (data.province !== undefined) updateData.province = data.province
    if (data.postal_code !== undefined) updateData.postalCode = data.postal_code
    if (data.country !== undefined) updateData.country = data.country
    
    // Handle combined address field (from frontend)
    if (data.address !== undefined) {
      // Try to parse the address format: "123 Main St, Toronto, ON M5V 3A8"
      const addressParts = data.address.split(',')
      if (addressParts.length >= 3) {
        updateData.streetAddress = addressParts[0].trim()
        updateData.city = addressParts[1].trim()
        const lastPart = addressParts[2].trim().split(' ')
        if (lastPart.length >= 2) {
          updateData.province = lastPart[0].trim()
          updateData.postalCode = lastPart.slice(1).join(' ').trim()
        }
      } else {
        // If parsing fails, store as street address
        updateData.streetAddress = data.address
      }
    }
    if (data.equipment_types !== undefined) updateData.equipmentTypes = data.equipment_types
    if (data.coverage_areas !== undefined) updateData.coverageAreas = data.coverage_areas
    if (data.capacity !== undefined) updateData.capacity = data.capacity
    if (data.specialties !== undefined) updateData.specialties = data.specialties
    if (data.insurance_company !== undefined) updateData.insuranceCompany = data.insurance_company
    if (data.liability_coverage !== undefined) updateData.liabilityCoverage = data.liability_coverage
    if (data.cargo_coverage !== undefined) updateData.cargoCoverage = data.cargo_coverage
    if (data.auto_coverage !== undefined) updateData.autoCoverage = data.auto_coverage
    if (data.insurance_expiry !== undefined) updateData.insuranceExpiry = new Date(data.insurance_expiry)
    if (data.payment_terms !== undefined) updateData.paymentTerms = data.payment_terms
    if (data.credit_score !== undefined) updateData.creditScore = data.credit_score
    if (data.rate_per_mile !== undefined) updateData.ratePerMile = data.rate_per_mile
    if (data.status !== undefined) updateData.status = data.status.toUpperCase() as any
    if (data.preferred !== undefined) updateData.preferred = data.preferred
    if (data.verified !== undefined) updateData.verified = data.verified
    if (data.notes !== undefined) updateData.notes = data.notes

    // Sync vendor in Zoho on carrier updates.
    // If vendor exists use update, otherwise create and persist external ID only when carrier is ACTIVE.
    let nextStatus: string | undefined
    let zohoSyncMode: 'update' | 'create' | 'skip_inactive' | 'unknown' = 'unknown'
    try {
      nextStatus = (updateData.status ?? currentCarrier.status) as string
      const shouldSyncVendor = String(nextStatus).toUpperCase() === 'ACTIVE'

      const zohoPayload = {
        name: updateData.name ?? currentCarrier.name,
        contactName: updateData.contactName ?? currentCarrier.contactName,
        contactEmail: updateData.contactEmail ?? currentCarrier.contactEmail,
        contactPhone: updateData.contactPhone ?? currentCarrier.contactPhone ?? undefined,
        streetAddress: updateData.streetAddress ?? currentCarrier.streetAddress ?? undefined,
        city: updateData.city ?? currentCarrier.city ?? undefined,
        province: updateData.province ?? currentCarrier.province ?? undefined,
        postalCode: updateData.postalCode ?? currentCarrier.postalCode ?? undefined,
        country: updateData.country ?? currentCarrier.country ?? 'Canada',
      }

      if (currentCarrier.carrierExternalId) {
        zohoSyncMode = 'update'
        const zohoVendor = await zohoBooksService.updateVendorFromCarrier(currentCarrier.carrierExternalId, zohoPayload)
        await logZohoSyncEvent({
          entity: 'carrier_vendor_create',
          status: 'success',
          message: 'Carrier update synced to existing Zoho vendor',
          metadata: {
            carrierId,
            zohoVendorId: zohoVendor.vendorId,
            mode: 'update',
          },
        })
      } else if (shouldSyncVendor) {
        zohoSyncMode = 'create'
        const zohoVendor = await zohoBooksService.createVendorFromCarrier(zohoPayload)
        updateData.carrierExternalId = zohoVendor.vendorId
        await logZohoSyncEvent({
          entity: 'carrier_vendor_create',
          status: 'success',
          message: 'Carrier update synced by creating Zoho vendor',
          metadata: {
            carrierId,
            zohoVendorId: zohoVendor.vendorId,
            mode: 'create',
          },
        })
      } else {
        zohoSyncMode = 'skip_inactive'
        await logZohoSyncEvent({
          entity: 'carrier_vendor_create',
          status: 'success',
          message: 'Skipped Zoho vendor sync: carrier not active',
          metadata: {
            carrierId,
            mode: 'skip_inactive',
            nextStatus,
          },
        })
      }
    } catch (zohoError) {
      await logZohoSyncEvent({
        entity: 'carrier_vendor_create',
        status: 'error',
        message: 'Failed syncing carrier update to Zoho vendor',
        metadata: {
          carrierId,
          mode: zohoSyncMode,
          nextStatus,
          error: zohoError instanceof Error ? zohoError.message : String(zohoError),
        },
      })
    }
    
    const updatedCarrier = await prisma.carrier.update({
      where: { id: carrierId },
      data: updateData
    })
    
    return transformCarrierToFrontend(updatedCarrier, [])
  } catch (error) {
    console.error('Error updating carrier:', error)
    return null
  }
}

// Delete carrier
export async function deleteCarrier(carrierId: string, deletedById?: number): Promise<boolean> {
  try {
    const now = new Date()
    await prisma.$transaction([
      prisma.carrier.update({
        where: { id: carrierId },
        data: {
          deletedAt: now,
          deletedById: deletedById ?? null,
        },
      }),
      // Soft-delete all rates for this carrier as well.
      prisma.rate.updateMany({
        where: { carrierId, deletedAt: null },
        data: {
          deletedAt: now,
          deletedById: deletedById ?? null,
        },
      }),
    ])
    
    return true
  } catch (error) {
    console.error('Error deleting carrier:', error)
    return false
  }
}

// Build base where clause for filtering (shared by getAllCarriers and getCarrierStats).
// When forStats is true, status is omitted so counts can be computed per status with same filters.
function buildCarrierWhereClause(filters: AdminCarrierFilters = {}, forStats = false): Record<string, unknown> {
  const whereClause: any = {}
  whereClause.deletedAt = null
  if (!forStats && filters.status) {
    whereClause.status = filters.status.toUpperCase()
  }
  if (filters.preferred !== undefined) {
    whereClause.preferred = filters.preferred
  }
  if (filters.verified !== undefined) {
    whereClause.verified = filters.verified
  }
  if (filters.equipment_type) {
    whereClause.equipmentTypes = { has: filters.equipment_type }
  }
  if (filters.coverage_area) {
    whereClause.coverageAreas = { has: filters.coverage_area }
  }
  if (filters.performance_level) {
    if (filters.performance_level === 'high') {
      whereClause.performanceScore = { gte: 90 }
    } else if (filters.performance_level === 'medium') {
      whereClause.performanceScore = { gte: 80, lt: 90 }
    } else if (filters.performance_level === 'low') {
      whereClause.performanceScore = { lt: 80 }
    }
  }
  if (filters.search) {
    const search = filters.search.trim()
    // Search only carrier details, contact, and address/location.
    whereClause.OR = [
      // Carrier details
      { name: { contains: search, mode: 'insensitive' } },
      { dotNumber: { contains: search, mode: 'insensitive' } },
      { mcNumber: { contains: search, mode: 'insensitive' } },
      { businessType: { contains: search, mode: 'insensitive' } },
      { website: { contains: search, mode: 'insensitive' } },
      // Contact
      { contactName: { contains: search, mode: 'insensitive' } },
      { contactTitle: { contains: search, mode: 'insensitive' } },
      { contactEmail: { contains: search, mode: 'insensitive' } },
      { contactPhone: { contains: search, mode: 'insensitive' } },
      { contactMobile: { contains: search, mode: 'insensitive' } },
      // Address / location
      { streetAddress: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
      { province: { contains: search, mode: 'insensitive' } },
      { postalCode: { contains: search, mode: 'insensitive' } },
      { country: { contains: search, mode: 'insensitive' } }
    ]
  }
  return whereClause
}

/** Get carrier IDs where any array field (equipment, coverage, specialties, certifications) contains the search string (case-insensitive). */
async function getCarrierIdsWithArrayFieldContaining(search: string): Promise<string[]> {
  if (!search?.trim()) return []
  const pattern = `%${search.trim().replace(/%/g, '\\%').replace(/_/g, '\\_')}%`
  try {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM carriers
      WHERE equipment_types::text ILIKE ${pattern}
         OR coverage_areas::text ILIKE ${pattern}
         OR specialties::text ILIKE ${pattern}
         OR certifications::text ILIKE ${pattern}
    `
    return rows.map((r: { id: string }) => r.id)
  } catch (e) {
    console.error('getCarrierIdsWithArrayFieldContaining error:', e)
    return []
  }
}

// Get carrier statistics. Optional filters apply the same search/equipment/location/etc. as the list (status is ignored for tab counts).
export async function getCarrierStats(filters?: Partial<AdminCarrierFilters>): Promise<CarrierStats> {
  try {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const baseWhere = buildCarrierWhereClause({ ...filters }, true)

    if (filters?.search?.trim()) {
      const arrayMatchIds = await getCarrierIdsWithArrayFieldContaining(filters.search)
      if (arrayMatchIds.length > 0) {
        const orList = Array.isArray(baseWhere.OR) ? baseWhere.OR : []
        baseWhere.OR = [...orList, { id: { in: arrayMatchIds } }]
      }
    }

    const [
      totalCarriers,
      activeCarriers,
      inactiveCarriers,
      pendingCarriers,
      suspendedCarriers,
      preferredCarriers,
      verifiedCarriers,
      carriersThisMonth,
      matchingCarriers
    ] = await Promise.all([
      prisma.carrier.count({ where: baseWhere }),
      prisma.carrier.count({ where: { ...baseWhere, status: 'ACTIVE' } }),
      prisma.carrier.count({ where: { ...baseWhere, status: 'INACTIVE' } }),
      prisma.carrier.count({ where: { ...baseWhere, status: 'PENDING' } }),
      prisma.carrier.count({ where: { ...baseWhere, status: 'SUSPENDED' } }),
      prisma.carrier.count({ where: { ...baseWhere, preferred: true } }),
      prisma.carrier.count({ where: { ...baseWhere, verified: true } }),
      prisma.carrier.count({
        where: {
          ...baseWhere,
          createdAt: { gte: startOfMonth }
        }
      }),
      prisma.carrier.findMany({
        where: baseWhere,
        select: { id: true }
      })
    ])

    const carrierIds = matchingCarriers.map((carrier) => carrier.id)
    const orderCarrierFilter = carrierIds.length > 0
      ? { carrierId: { in: carrierIds } }
      : { carrierId: { in: [] } }

    const [totalActiveLoads, deliveredForPerformance] = carrierIds.length > 0
      ? await Promise.all([
          prisma.order.count({
            where: {
              deletedAt: null,
              status: { in: ['CONFIRMED', 'IN_TRANSIT'] },
              ...orderCarrierFilter
            }
          }),
          prisma.order.findMany({
            where: {
              deletedAt: null,
              status: 'DELIVERED',
              actualDeliveryDate: { not: null },
              estimatedDeliveryDate: { not: null },
              ...orderCarrierFilter
            },
            select: {
              actualDeliveryDate: true,
              estimatedDeliveryDate: true
            }
          })
        ])
      : [0, []]

    const onTimeDeliveries = deliveredForPerformance.filter((order) => {
      if (!order.actualDeliveryDate || !order.estimatedDeliveryDate) return false
      const actualDay = new Date(
        order.actualDeliveryDate.getFullYear(),
        order.actualDeliveryDate.getMonth(),
        order.actualDeliveryDate.getDate()
      ).getTime()
      const estimatedDay = new Date(
        order.estimatedDeliveryDate.getFullYear(),
        order.estimatedDeliveryDate.getMonth(),
        order.estimatedDeliveryDate.getDate()
      ).getTime()
      return actualDay <= estimatedDay
    }).length
    const avgPerformanceScore = deliveredForPerformance.length > 0
      ? Math.round((onTimeDeliveries / deliveredForPerformance.length) * 100)
      : null
    
    return {
      total_carriers: totalCarriers,
      active_carriers: activeCarriers,
      inactive_carriers: inactiveCarriers,
      pending_carriers: pendingCarriers,
      suspended_carriers: suspendedCarriers,
      preferred_carriers: preferredCarriers,
      verified_carriers: verifiedCarriers,
      avg_performance_score: avgPerformanceScore,
      total_active_loads: totalActiveLoads,
      total_available_capacity: 0,
      carriers_added_this_month: carriersThisMonth
    }
  } catch (error) {
    console.error('Error getting carrier stats:', error)
    return {
      total_carriers: 0,
      active_carriers: 0,
      inactive_carriers: 0,
      pending_carriers: 0,
      suspended_carriers: 0,
      preferred_carriers: 0,
      verified_carriers: 0,
      avg_performance_score: null,
      total_active_loads: 0,
      total_available_capacity: 0,
      carriers_added_this_month: 0
    }
  }
}

// Bulk update carrier status
export async function bulkUpdateCarrierStatus(
  carrierIds: string[],
  status: 'active' | 'inactive' | 'pending' | 'suspended'
): Promise<number> {
  if (carrierIds.length === 0) return 0
  
  try {
    const nextStatus = status.toUpperCase()

    // If bulk activating, create Zoho vendors for carriers that don't have one yet.
    if (nextStatus === 'ACTIVE') {
      const carriersNeedingVendors = await prisma.carrier.findMany({
        where: {
          id: { in: carrierIds },
          carrierExternalId: null,
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          contactName: true,
          contactEmail: true,
          contactPhone: true,
          streetAddress: true,
          city: true,
          province: true,
          postalCode: true,
          country: true,
        },
      })

      for (const carrier of carriersNeedingVendors) {
        try {
          const zohoVendor = await zohoBooksService.createVendorFromCarrier({
            name: carrier.name,
            contactName: carrier.contactName ?? undefined,
            contactEmail: carrier.contactEmail,
            contactPhone: carrier.contactPhone ?? undefined,
            streetAddress: carrier.streetAddress ?? undefined,
            city: carrier.city ?? undefined,
            province: carrier.province ?? undefined,
            postalCode: carrier.postalCode ?? undefined,
            country: carrier.country ?? 'Canada',
          })

          await prisma.carrier.update({
            where: { id: carrier.id },
            data: { carrierExternalId: zohoVendor.vendorId, updatedAt: new Date() },
          })

          await logZohoSyncEvent({
            entity: 'carrier_vendor_create',
            status: 'success',
            message: 'Carrier bulk activation synced by creating Zoho vendor',
            metadata: {
              carrierId: carrier.id,
              zohoVendorId: zohoVendor.vendorId,
              mode: 'bulk_create',
            },
          })
        } catch (zohoError) {
          await logZohoSyncEvent({
            entity: 'carrier_vendor_create',
            status: 'error',
            message: 'Failed syncing carrier bulk activation to Zoho vendor',
            metadata: {
              carrierId: carrier.id,
              mode: 'bulk_create',
              error: zohoError instanceof Error ? zohoError.message : String(zohoError),
            },
          })
        }
      }
    }

    const result = await prisma.carrier.updateMany({
      where: {
        id: { in: carrierIds }
      },
      data: {
        status: nextStatus as any,
        updatedAt: new Date()
      }
    })
    
    return result.count
  } catch (error) {
    console.error('Error bulk updating carriers:', error)
    return 0
  }
}

// Helper function to calculate carrier response time from CarrierQuote records
async function calculateCarrierResponseTime(carrierId: string): Promise<number> {
  try {
    console.log(`[DEBUG] Calculating response time for carrier: ${carrierId}`)
    
    const carrierQuotes = await prisma.carrierQuote.findMany({
      where: {
        carrierId: carrierId
      },
      include: {
        carrierRequest: {
          select: {
            sentAt: true
          }
        }
      }
    })
    
    console.log(`[DEBUG] Found ${carrierQuotes.length} carrier quotes for ${carrierId}`)
    
    // Calculate response times where both sentAt and receivedAt exist
    const responseTimes = carrierQuotes
      .filter(cq => cq.carrierRequest && cq.carrierRequest.sentAt && cq.receivedAt)
      .map(cq => {
        const sentAt = new Date(cq.carrierRequest.sentAt)
        const receivedAt = new Date(cq.receivedAt)
        const diffMs = receivedAt.getTime() - sentAt.getTime()
        const hours = diffMs / (1000 * 60 * 60) // Convert to hours
        console.log(`[DEBUG] Response time for ${carrierId}: ${hours} hours (sent: ${sentAt}, received: ${receivedAt})`)
        return hours
      })
    
    console.log(`[DEBUG] Valid response times for ${carrierId}: ${responseTimes.length}`)
    
    if (responseTimes.length > 0) {
      const avgTime = responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length
      console.log(`[DEBUG] Average response time for ${carrierId}: ${avgTime} hours`)
      return avgTime
    }
    
    console.log(`[DEBUG] No valid response times found for ${carrierId}`)
    return 0 // Return 0 if no response time data available
  } catch (error) {
    console.error('Error calculating carrier response time:', error)
    return 0
  }
}

// Helper function to get last quote date for a carrier
async function getCarrierLastQuoteDate(carrierId: string): Promise<Date | null> {
  try {
    console.log(`[DEBUG] Getting last quote date for carrier: ${carrierId}`)
    
    // Get the most recent CarrierQuote or CarrierQuoteRequest
    const [lastCarrierQuote, lastQuoteRequest] = await Promise.all([
      // Most recent CarrierQuote response
      prisma.carrierQuote.findFirst({
        where: { carrierId: carrierId },
        orderBy: { receivedAt: 'desc' },
        select: { receivedAt: true }
      }),
      // Most recent CarrierQuoteRequest sent
      prisma.carrierQuoteRequest.findFirst({
        where: { carrierId: carrierId },
        orderBy: { sentAt: 'desc' },
        select: { sentAt: true }
      })
    ])
    
    console.log(`[DEBUG] Last carrier quote for ${carrierId}:`, lastCarrierQuote)
    console.log(`[DEBUG] Last quote request for ${carrierId}:`, lastQuoteRequest)
    
    // Compare dates and return the most recent
    const quoteDate = lastCarrierQuote?.receivedAt
    const requestDate = lastQuoteRequest?.sentAt
    
    if (quoteDate && requestDate) {
      const mostRecent = quoteDate > requestDate ? quoteDate : requestDate
      console.log(`[DEBUG] Most recent date for ${carrierId}: ${mostRecent}`)
      return mostRecent
    } else if (quoteDate) {
      console.log(`[DEBUG] Only quote date found for ${carrierId}: ${quoteDate}`)
      return quoteDate
    } else if (requestDate) {
      console.log(`[DEBUG] Only request date found for ${carrierId}: ${requestDate}`)
      return requestDate
    }
    
    console.log(`[DEBUG] No quote activity found for ${carrierId}`)
    return null
  } catch (error) {
    console.error('Error getting carrier last quote date:', error)
    return null
  }
}

// Helper function to transform database carrier to frontend format
function transformCarrierToFrontend(carrier: any, contacts: any[] = []): Carrier {
  return {
    id: carrier.id,
    name: carrier.name,
    dot_number: carrier.dotNumber,
    mc_number: carrier.mcNumber,
    business_type: carrier.businessType,
    year_established: carrier.yearEstablished,
    website: carrier.website,
    
    contact_info: {
      name: carrier.contactName,
      email: carrier.contactEmail,
      phone: carrier.contactPhone,
      mobile: carrier.contactMobile,
      title: carrier.contactTitle,
      address: `${carrier.streetAddress}, ${carrier.city}, ${carrier.province} ${carrier.postalCode}`,
      city: carrier.city,
      province: carrier.province,
      postal_code: carrier.postalCode,
      country: carrier.country
    },
    
    // Use actual contacts from carrier_contacts table, or fallback to carrier data
    contacts: contacts.length > 0 ? contacts.map(contact => ({
      id: contact.id,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone || '',
      mobile: contact.mobile || contact.phone || '',
      type: contact.isPrimary ? 'primary' : 'dispatch',
      notes: contact.notes || ''
    })) : [{
      id: '1',
      name: carrier.contactName,
      title: carrier.contactTitle || 'Primary Contact',
      email: carrier.contactEmail,
      phone: carrier.contactPhone,
      mobile: carrier.contactMobile,
      type: 'primary',
      notes: ''
    }],
    
    rating: carrier.rating || 0,
    performance_score: carrier.performanceScore || 0,
    total_loads: carrier.totalLoads || 0,
    active_loads: carrier.activeLoads || 0,
    available_capacity: carrier.availableCapacity || 0,
    on_time_rate: carrier.onTimeRate || 0,
    damage_claim_rate: carrier.damageClaimRate || 0,
    avg_response_time: carrier.avgResponseTime || 0,
    
    equipment_types: carrier.equipmentTypes || [],
    coverage_areas: carrier.coverageAreas || [],
    capacity: carrier.capacity || 0,
    specialties: carrier.specialties || [],
    certifications: carrier.certifications || ['DOT Compliant'],
    
    insurance: {
      liability: carrier.liabilityCoverage || '',
      cargo: carrier.cargoCoverage || '',
      auto: carrier.autoCoverage || '',
      expiry: carrier.insuranceExpiry ? carrier.insuranceExpiry.toISOString().split('T')[0] : '',
      company: carrier.insuranceCompany
    },
    
    payment_terms: carrier.paymentTerms,
    credit_score: carrier.creditScore || '',
    rate_per_mile: carrier.ratePerMile,

    fuel_surcharge_type: carrier.fuelSurchargeType || undefined,
    fuel_surcharge: carrier.fuelSurcharge != null ? Number(carrier.fuelSurcharge) : undefined,
    fuel_surcharge_effective_date: carrier.fuelSurchargeEffectiveDate ? carrier.fuelSurchargeEffectiveDate.toISOString().split('T')[0] : undefined,
    fuel_surcharge_notes: carrier.fuelSurchargeNotes || undefined,
    include_fuel_surcharge_in_base_price: carrier.includeFuelSurchargeInBasePrice ?? false,
    last_pricing_updated_at: carrier.lastPricingUpdatedAt ? carrier.lastPricingUpdatedAt.toISOString() : undefined,
    last_pricing_updated_by_name: carrier.lastPricingUpdatedBy ? `${carrier.lastPricingUpdatedBy.firstName || ''} ${carrier.lastPricingUpdatedBy.lastName || ''}`.trim() : undefined,
    
    status: carrier.status.toLowerCase() as any,
    preferred: carrier.preferred || false,
    verified: carrier.verified || false,
    
    joined_date: carrier.joinedDate ? carrier.joinedDate.toISOString().split('T')[0] : '',
    last_load_date: carrier.lastLoadDate ? carrier.lastLoadDate.toISOString().split('T')[0] : undefined,
    last_quote_date: carrier.lastQuoteDate ? carrier.lastQuoteDate.toISOString().split('T')[0] : undefined,
    created_at: carrier.createdAt.toISOString(),
    updated_at: carrier.updatedAt.toISOString(),
    
    notes: carrier.notes
  }
}