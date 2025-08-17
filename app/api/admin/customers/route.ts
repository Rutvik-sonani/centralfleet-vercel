import { NextRequest, NextResponse } from 'next/server'
import { getAllCustomers, getCustomerStats, createCustomer, CustomerFilters } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'

// GET /api/admin/customers - List customers with filtering and stats
export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getCustomerStats()
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Parse filters
    const filters: CustomerFilters = {
      status: searchParams.get('status') || undefined,
      customer_type: (searchParams.get('customer_type') as 'individual' | 'business') || undefined,
      search: searchParams.get('search') || undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined
    }
    
    const { customers, total } = await getAllCustomers(filters)
    
    return NextResponse.json({
      success: true,
      customers,
      total,
      filters: {
        ...filters,
        limit: filters.limit,
        offset: filters.offset
      }
    })
  } catch (error) {
    console.error('Admin get customers error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// POST /api/admin/customers - Create a new customer
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const data = await request.json()
    const { first_name, last_name, email, phone, company, customer_type, additional_data } = data
    
    // Validate required fields
    if (!first_name || !last_name || !email) {
      return NextResponse.json(
        { 
          success: false,
          error: 'First name, last name, and email are required' 
        },
        { status: 400 }
      )
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid email format' 
        },
        { status: 400 }
      )
    }
    
    // Validate company name is required
    if (!company || company.trim() === '') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Company name is required' 
        },
        { status: 400 }
      )
    }
    
    // Validate customer type is required
    if (!customer_type || customer_type.trim() === '') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Customer type is required' 
        },
        { status: 400 }
      )
    }
    
    const customerData = {
      first_name,
      last_name,
      email,
      phone,
      company,
      customer_type: customer_type || 'individual',
      additional_data
    }
    
    const customer = await createCustomer(customerData)
    
    if (!customer) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Failed to create customer. Email might already be in use.' 
        },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      customer,
      message: 'Customer created successfully'
    }, { status: 201 })
    
  } catch (error) {
    console.error('Admin create customer error:', error)
    
    // Handle unique constraint violation (email already exists)
    if (error instanceof Error && error.message.includes('Unique constraint failed')) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Email address is already in use' 
        },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}