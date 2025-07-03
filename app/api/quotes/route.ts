import { NextRequest, NextResponse } from 'next/server'
import { createQuote, getQuotesByUserId, getQuoteSummary } from '@/lib/quotes'
import { getUserByEmail } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // Get auth token from cookies
    const authToken = request.cookies.get('auth-token')?.value

    if (!authToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    let userId: number
    try {
      const payload = JSON.parse(atob(authToken.split('.')[1]))
      const jwtUserId = payload.userId
      const email = payload.email
      
      if (!jwtUserId || !email) {
        throw new Error('Missing userId or email in token')
      }
      
      // Look up user by email to get the integer ID
      const user = await getUserByEmail(email)
      if (!user) {
        throw new Error('User not found')
      }
      
      userId = parseInt(user.id)
      if (isNaN(userId)) {
        throw new Error('Invalid user ID')
      }
    } catch (jwtError) {
      console.error('JWT Error:', jwtError)
      return NextResponse.json(
        { error: 'Invalid authentication token' },
        { status: 401 }
      )
    }

    // Validate required fields
    const requiredFields = [
      'pickup_address', 'pickup_city', 'pickup_state', 'pickup_zip',
      'delivery_address', 'delivery_city', 'delivery_state', 'delivery_zip', 'vehicles'
    ]
    
    for (const field of requiredFields) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }
    
    // Validate vehicles array
    if (!Array.isArray(data.vehicles) || data.vehicles.length === 0) {
      return NextResponse.json(
        { error: 'At least one vehicle is required' },
        { status: 400 }
      )
    }
    
    // Validate each vehicle
    for (const vehicle of data.vehicles) {
      if (!vehicle.year || !vehicle.make || !vehicle.model) {
        return NextResponse.json(
          { error: 'Vehicle year, make, and model are required' },
          { status: 400 }
        )
      }
    }
    
    console.log('API: Extracted userId from token:', userId)
    console.log('API: Creating quote with data:', JSON.stringify({ ...data, user_id: userId }, null, 2))
    
    const quote = await createQuote({ ...data, user_id: userId })
    
    if (!quote) {
      console.error('API: Quote creation returned null')
      return NextResponse.json(
        { error: 'Failed to create quote - database operation failed' },
        { status: 500 }
      )
    }
    
    console.log('API: Quote created successfully:', quote.quote_id)
    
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
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const status = searchParams.get('status')
    const summary = searchParams.get('summary')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }
    
    const userIdNum = parseInt(userId)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user_id' },
        { status: 400 }
      )
    }
    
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
    
    const result = await getQuotesByUserId(userIdNum, status || undefined, {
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