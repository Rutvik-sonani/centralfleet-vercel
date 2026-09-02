import { NextRequest, NextResponse } from 'next/server'
import { createQuote, getQuotesByOrganization, getQuoteSummary } from '@/lib/quotes'
import { getAuth } from '@/lib/auth'
import { notifyCustomerInquiryWebhook } from '@/lib/services/inquiry-webhook-service'

export async function POST(request: NextRequest) {
  try {
    console.log('API: Quote creation request received')
    const data = await request.json()
    console.log('API: Request data:', JSON.stringify(data, null, 2))

    // Get authenticated user
    console.log('API: Getting authentication...')
    const { user } = await getAuth()
    console.log('API: Auth result:', user ? { id: user.id, email: user.email } : 'No user')

    if (!user) {
      console.log('API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      console.log('API: Invalid user ID:', user.id)
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }
    console.log('API: User authenticated successfully, userId:', userId)

    // Normalize and validate data
    const normalizedData = { ...data }
    
    // Fix pickup state and zip if they're in wrong format
    if (normalizedData.pickup_state && normalizedData.pickup_state.includes(' ')) {
      const parts = normalizedData.pickup_state.split(' ')
      normalizedData.pickup_state = parts[0] // Take first part as state
      if (parts.length > 1 && normalizedData.pickup_zip === 'USA') {
        normalizedData.pickup_zip = parts[1] // Take second part as zip
      }
    }
    
    // Fix delivery zip if it's "USA"
    if (normalizedData.delivery_zip === 'USA') {
      normalizedData.delivery_zip = '' // Clear invalid zip
    }
    
    // Fix pickup zip if it's "USA"
    if (normalizedData.pickup_zip === 'USA') {
      normalizedData.pickup_zip = '' // Clear invalid zip
    }
    
    // Validate required fields
    const requiredFields = [
      'pickup_address', 'pickup_city',
      'delivery_address', 'delivery_city', 'vehicles'
    ]
    
    for (const field of requiredFields) {
      if (!normalizedData[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }
    
    // Validate vehicles array
    if (!Array.isArray(normalizedData.vehicles) || normalizedData.vehicles.length === 0) {
      return NextResponse.json(
        { error: 'At least one vehicle is required' },
        { status: 400 }
      )
    }
    
    // Validate each vehicle
    for (const vehicle of normalizedData.vehicles) {
      if (!vehicle.year || !vehicle.make || !vehicle.model || !vehicle.type) {
        return NextResponse.json(
          { error: 'Vehicle year, make, model, and type are required' },
          { status: 400 }
        )
      }
    }
    
    console.log('API: Extracted userId from token:', userId)
    console.log('API: Creating quote with normalized data:', JSON.stringify({ ...normalizedData, user_id: userId }, null, 2))
    
    const rawOrg = user.organizationId
    const parsedOrg =
      rawOrg && rawOrg !== '0' ? parseInt(String(rawOrg), 10) : undefined
    const organization_id =
      parsedOrg !== undefined &&
      !Number.isNaN(parsedOrg) &&
      parsedOrg !== 0 &&
      parsedOrg !== userId
        ? parsedOrg
        : undefined

    const quote = await createQuote({
      ...normalizedData,
      user_id: userId,
      organization_id,
    })
    
    if (!quote) {
      console.error('API: Quote creation returned null')
      return NextResponse.json(
        { error: 'Failed to create quote - database operation failed' },
        { status: 500 }
      )
    }
    
    console.log('API: Quote created successfully:', quote.quote_id)

    const quoteOrgId =
      typeof (quote as { organizationId?: number }).organizationId === 'number'
        ? (quote as { organizationId?: number }).organizationId
        : organization_id

    notifyCustomerInquiryWebhook({
      userId,
      organizationId: quoteOrgId,
      quote,
      requestData: {
        ...normalizedData,
        user_id: userId,
        organization_id: quoteOrgId,
      },
    })
    
    return NextResponse.json({
      success: true,
      quote
    })
  } catch (error) {
    console.error('Create quote error:', error)
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user instead of requiring user_id param
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    const userIdNum = parseInt(user.id)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const summary = searchParams.get('summary')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')
    
    if (summary === 'true') {
      const summaryData = await getQuoteSummary(userIdNum)
      return NextResponse.json({
        success: true,
        summary: summaryData
      })
    }
    
    // Parse pagination parameters
    const limitNum = limit ? parseInt(limit) : undefined
    const offsetNum = offset ? parseInt(offset) : undefined
    
    const result = await getQuotesByOrganization(userIdNum, status || undefined, {
      limit: limitNum,
      offset: offsetNum,
      search: search || undefined
    })
    
    return NextResponse.json({
      success: true,
      quotes: result.quotes,
      total: result.total
    })
  } catch (error) {
    console.error('Get quotes error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}