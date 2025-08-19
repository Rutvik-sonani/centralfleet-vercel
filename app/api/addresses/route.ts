import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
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
    const addresses = await prisma.address.findMany({
      where: { userId: parseInt(user.id) },
      select: {
        id: true,
        name: true,
        address: true,
        isMain: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true
      },
      orderBy: [
        { isMain: 'desc' },
        { createdAt: 'asc' }
      ]
    })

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
      await prisma.address.updateMany({
        where: {
          userId: parseInt(user.id),
          isMain: true
        },
        data: { isMain: false }
      })
    }

    // Check if this is the user's first address, make it main automatically
    const existingCount = await prisma.address.count({
      where: { userId: parseInt(user.id) }
    })
    
    const shouldBeMain = isMain || existingCount === 0

    // Create the new address
    const newAddress = await prisma.address.create({
      data: {
        userId: parseInt(user.id),
        name,
        address,
        isMain: shouldBeMain,
        contactPerson: contactPerson || null,
        contactPhone: contactPhone || null,
        placeDetails: placeDetails || null
      },
      select: {
        id: true,
        name: true,
        address: true,
        isMain: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true
      }
    })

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