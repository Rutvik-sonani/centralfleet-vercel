import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { getAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    console.log('Address API: Getting user addresses...')
    
    // Get authenticated user
    const { user } = await getAuth()
    console.log('Address API: Auth result:', user ? { id: user.id, email: user.email } : 'No user')

    if (!user) {
      console.log('Address API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get all addresses for the user
    const result = await pool.query(
      `SELECT id, name, address, is_main as "isMain", contact_person as "contactPerson", contact_phone as "contactPhone", place_details as "placeDetails"
       FROM addresses 
       WHERE user_id = $1 
       ORDER BY is_main DESC, created_at ASC`,
      [user.id]
    )
    const addresses = result.rows

    console.log('Address API: Found addresses:', addresses.length)
    return NextResponse.json({
      success: true,
      addresses: addresses
    })

  } catch (error) {
    console.error('Get addresses error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('Address API: Creating new address...')
    
    // Get authenticated user
    const { user } = await getAuth()
    console.log('Address API: Auth result:', user ? { id: user.id, email: user.email } : 'No user')

    if (!user) {
      console.log('Address API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { name, address, isMain, contactPerson, contactPhone, placeDetails } = await request.json()

    // Validate required fields
    if (!name || !address) {
      return NextResponse.json(
        { error: 'Address name and address are required' },
        { status: 400 }
      )
    }

    // If setting as main address, unset other main addresses first
    if (isMain) {
      await pool.query(
        'UPDATE addresses SET is_main = false WHERE user_id = $1 AND is_main = true',
        [user.id]
      )
    }

    // Check if this is the user's first address, make it main automatically
    const countResult = await pool.query(
      'SELECT COUNT(*) as count FROM addresses WHERE user_id = $1',
      [user.id]
    )
    const existingCount = parseInt(countResult.rows[0].count)
    
    const shouldBeMain = isMain || existingCount === 0

    // Create the new address
    const result = await pool.query(
      `INSERT INTO addresses (id, user_id, name, address, is_main, contact_person, contact_phone, place_details, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
       RETURNING id, name, address, is_main as "isMain", contact_person as "contactPerson", contact_phone as "contactPhone", place_details as "placeDetails"`,
      [
        'addr-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
        user.id,
        name,
        address,
        shouldBeMain,
        contactPerson || null,
        contactPhone || null,
        placeDetails ? JSON.stringify(placeDetails) : null
      ]
    )
    const newAddress = result.rows[0]

    console.log('Address API: Address created successfully:', newAddress.id)
    return NextResponse.json({
      success: true,
      address: newAddress
    })

  } catch (error) {
    console.error('Create address error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}