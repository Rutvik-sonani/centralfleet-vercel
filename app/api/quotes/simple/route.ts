import { NextRequest, NextResponse } from 'next/server'
import { createQuote } from '@/lib/quotes'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    
    console.log('Simple API: Received data:', JSON.stringify(data, null, 2))
    
    // Validate required fields
    if (!data.user_id || !data.pickup_address || !data.delivery_address || !data.vehicles) {
      return NextResponse.json(
        { error: 'Missing required fields: user_id, pickup_address, delivery_address, vehicles' },
        { status: 400 }
      )
    }
    
    // Ensure we have basic location info with sensible defaults
    const quoteData = {
      user_id: data.user_id,
      pickup_address: data.pickup_address,
      pickup_city: data.pickup_city || 'To be confirmed',
      pickup_state: data.pickup_state || 'To be confirmed', 
      pickup_zip: data.pickup_zip || '000000',
      pickup_contact_name: data.pickup_contact_name,
      pickup_contact_phone: data.pickup_contact_phone,
      pickup_contact_email: data.pickup_contact_email,
      pickup_instructions: data.pickup_instructions,
      
      delivery_address: data.delivery_address,
      delivery_city: data.delivery_city || 'To be confirmed',
      delivery_state: data.delivery_state || 'To be confirmed',
      delivery_zip: data.delivery_zip || '000000', 
      delivery_contact_name: data.delivery_contact_name,
      delivery_contact_phone: data.delivery_contact_phone,
      delivery_contact_email: data.delivery_contact_email,
      delivery_instructions: data.delivery_instructions,
      
      special_instructions: data.special_instructions,
      
      vehicles: data.vehicles.map((v: any) => ({
        vin: v.vin,
        year: parseInt(v.year),
        make: v.make,
        model: v.model,
        condition: v.condition,
        transport_type: v.transport_type
      }))
    }
    
    console.log('Simple API: Normalized data:', JSON.stringify(quoteData, null, 2))
    
    const quote = await createQuote(quoteData)
    
    if (!quote) {
      console.error('Simple API: Quote creation returned null')
      return NextResponse.json(
        { error: 'Failed to create quote - please check server logs for details' },
        { status: 500 }
      )
    }
    
    console.log('Simple API: Quote created successfully:', quote.quote_id)
    
    return NextResponse.json({
      success: true,
      quote,
      message: 'Quote created successfully'
    })
  } catch (error) {
    console.error('Simple API error:', error)
    return NextResponse.json(
      { error: `Server error: ${error.message}` },
      { status: 500 }
    )
  }
}