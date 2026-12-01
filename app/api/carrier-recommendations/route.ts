import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Carrier } from '@prisma/client'
/**
 * API route to get carrier recommendations based on pickup and delivery locations
 * Proxies request to external lead-quote API and returns carrier IDs
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Extract location parameters
    const pickupCity = searchParams.get('pickup_city')
    const pickupProvince = searchParams.get('pickup_province')  
    const dropoffCity = searchParams.get('dropoff_city')
    const dropoffProvince = searchParams.get('dropoff_province')
    
    // Validate required parameters
    if (!pickupCity || !pickupProvince || !dropoffCity || !dropoffProvince) {
      return NextResponse.json({
        success: false,
        error: 'Missing required parameters: pickup_city, pickup_province, dropoff_city, dropoff_province'
      }, { status: 400 })
    }
    
    const functionKey = process.env.LEAD_QUOTE_FUNCTION_KEY
    if (!functionKey) {
      return NextResponse.json({
        success: false,
        error: 'Carrier recommendation service is not configured'
      }, { status: 500 })
    }

    const externalApiUrl = `https://lead-quote.azurewebsites.net/api/leads-new?code=${encodeURIComponent(functionKey)}&pickup_city=${encodeURIComponent(pickupCity)}&dropoff_city=${encodeURIComponent(dropoffCity)}&pickup_province=${encodeURIComponent(pickupProvince)}&dropoff_province=${encodeURIComponent(dropoffProvince)}`

    console.log('Fetching carrier recommendations', { pickupCity, pickupProvince, dropoffCity, dropoffProvince })
    
    // Call external API with timeout
    const controller = new AbortController()
    let timeoutId: NodeJS.Timeout
    
    try {
      timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout
      const response = await fetch(externalApiUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      clearTimeout(timeoutId)
      
      if (!response.ok) {
        console.error('External API error:', response.status, response.statusText)
        return NextResponse.json({
          success: false,
          error: `External API error: ${response.status} ${response.statusText}`
        }, { status: response.status })
      }
      
      const data = await response.json()
      console.log('External API response:', data)
      
      // Extract carrier IDs from the response
      let carrierIds: string[] = []
      
      // Parse response based on actual structure from API testing
      if (data && data.status === 'success' && data.leads && Array.isArray(data.leads)) {
        // Extract IDs from leads array, filtering out null/undefined values
        carrierIds = data.leads
          .map((lead: any) => lead.id)
          .filter((id: any) => id !== null && id !== undefined)
          .map((id: any) => String(id)) // Convert to string
      }
      
      console.log('Extracted carrier IDs:', carrierIds)

      const carriers = await prisma.carrier.findMany({
        where: {
          carrierExternalId: {
            in: carrierIds
          }
        }
      })

      return NextResponse.json({
        success: true,
        data: {
          carriers: carriers
        }
      })
      
    } catch (fetchError: any) {
      if (timeoutId) clearTimeout(timeoutId)
      
      if (fetchError.name === 'AbortError') {
        console.error('Request timeout')
        return NextResponse.json({
          success: false,
          error: 'Request timeout - external API did not respond within 10 seconds'
        }, { status: 408 })
      }
      
      console.error('Fetch error:', fetchError)
      throw fetchError
    }
    
  } catch (error: any) {
    console.error('Carrier recommendations API error:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Internal server error'
    }, { status: 500 })
  }
}