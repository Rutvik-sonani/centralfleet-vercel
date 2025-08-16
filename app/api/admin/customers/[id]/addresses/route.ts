import { NextRequest, NextResponse } from 'next/server'
import { getCustomerAddresses, addCustomerAddress } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const customerId = parseInt(params.id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const addresses = await getCustomerAddresses(customerId)

    return NextResponse.json({
      success: true,
      addresses
    })

  } catch (error) {
    console.error('Error fetching customer addresses:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const customerId = parseInt(params.id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const addressData = await request.json()
    
    // Validate required fields
    if (!addressData.label?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Address label is required' },
        { status: 400 }
      )
    }

    if (!addressData.address?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Address is required' },
        { status: 400 }
      )
    }

    const address = await addCustomerAddress(customerId, addressData)
    
    if (!address) {
      return NextResponse.json(
        { success: false, error: 'Failed to add address' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      address
    })

  } catch (error) {
    console.error('Error adding customer address:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}