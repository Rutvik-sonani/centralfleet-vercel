import { NextRequest, NextResponse } from 'next/server'
import { getAllCarriers, getCarrierStats, createCarrier, bulkUpdateCarrierStatus } from '@/lib/admin/carriers'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats (same filters as list so tab counts match current search/filters)
    if (searchParams.get('stats') === 'true') {
      const statsFilters = {
        equipment_type: searchParams.get('equipment_type') || undefined,
        coverage_area: searchParams.get('coverage_area') || undefined,
        performance_level: (searchParams.get('performance_level') as 'high' | 'medium' | 'low') || undefined,
        preferred: searchParams.get('preferred') ? searchParams.get('preferred') === 'true' : undefined,
        search: searchParams.get('search') || undefined
      }
      const stats = await getCarrierStats(statsFilters)
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Parse filters
    const filters = {
      status: searchParams.get('status') || undefined,
      equipment_type: searchParams.get('equipment_type') || undefined,
      coverage_area: searchParams.get('coverage_area') || undefined,
      performance_level: (searchParams.get('performance_level') as 'high' | 'medium' | 'low') || undefined,
      preferred: searchParams.get('preferred') ? searchParams.get('preferred') === 'true' : undefined,
      verified: searchParams.get('verified') ? searchParams.get('verified') === 'true' : undefined,
      search: searchParams.get('search') || undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0
    }
    
    const { carriers, total } = await getAllCarriers(filters)
    
    return NextResponse.json({
      success: true,
      carriers,
      total,
      filters: {
        ...filters,
        limit: filters.limit,
        offset: filters.offset
      }
    })
  } catch (error) {
    console.error('Admin get carriers error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const data = await request.json()
    
    // Validate required fields
    const requiredFields = [
      'name', 'dot_number', 'mc_number', 'contact_name', 
      'contact_email', 'contact_phone', 'street_address', 
      'city', 'province', 'postal_code', 'insurance_expiry', 'payment_terms'
    ]
    
    const missingFields = requiredFields.filter(field => !data[field])
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          missing_fields: missingFields
        },
        { status: 400 }
      )
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.contact_email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }
    
    // Validate status
    const validStatuses = ['active', 'inactive', 'pending']
    if (data.status && !validStatuses.includes(data.status)) {
      return NextResponse.json(
        { error: 'Invalid status. Must be: active, inactive, or pending' },
        { status: 400 }
      )
    }
    
    // Set defaults
    const carrierData = {
      ...data,
      status: data.status || 'pending',
      preferred: data.preferred || false,
      verified: data.verified || false,
      equipment_types: data.equipment_types || [],
      coverage_areas: data.coverage_areas || [],
      specialties: data.specialties || [],
      country: data.country || 'Canada'
    }
    
    const newCarrier = await createCarrier(carrierData)
    
    if (!newCarrier) {
      return NextResponse.json(
        { error: 'Failed to create carrier' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Carrier created successfully',
      carrier: newCarrier
    }, { status: 201 })
  } catch (error) {
    console.error('Admin create carrier error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const data = await request.json()
    const { action, carrier_ids, status } = data
    
    if (action === 'bulk_update_status') {
      if (!carrier_ids || !Array.isArray(carrier_ids) || !status) {
        return NextResponse.json(
          { error: 'carrier_ids array and status are required for bulk update' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['active', 'inactive', 'pending', 'suspended']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      const updatedCount = await bulkUpdateCarrierStatus(carrier_ids, status)
      
      return NextResponse.json({
        success: true,
        message: `Updated ${updatedCount} carriers`,
        updated_count: updatedCount
      })
    }
    
    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Admin bulk update carriers error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}