import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getAuth } from '@/lib/auth'

const prisma = new PrismaClient()

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('Address API: Updating address:', params.id)
    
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

    // Check if address exists and belongs to user
    const existingAddress = await prisma.address.findFirst({
      where: {
        id: params.id,
        userId: user.id
      }
    })

    if (!existingAddress) {
      return NextResponse.json(
        { error: 'Address not found' },
        { status: 404 }
      )
    }

    // If setting as main address, unset other main addresses first
    if (isMain && !existingAddress.isMain) {
      await prisma.address.updateMany({
        where: {
          userId: user.id,
          isMain: true,
          id: { not: params.id }
        },
        data: {
          isMain: false
        }
      })
    }

    // Update the address
    const updatedAddress = await prisma.address.update({
      where: {
        id: params.id
      },
      data: {
        name,
        address,
        isMain,
        contactPerson: contactPerson || null,
        contactPhone: contactPhone || null,
        placeDetails: placeDetails || null
      }
    })

    console.log('Address API: Address updated successfully:', updatedAddress.id)
    return NextResponse.json({
      success: true,
      address: {
        id: updatedAddress.id,
        name: updatedAddress.name,
        address: updatedAddress.address,
        isMain: updatedAddress.isMain,
        contactPerson: updatedAddress.contactPerson,
        contactPhone: updatedAddress.contactPhone,
        placeDetails: updatedAddress.placeDetails
      }
    })

  } catch (error) {
    console.error('Update address error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('Address API: Deleting address:', params.id)
    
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

    // Check if address exists and belongs to user
    const existingAddress = await prisma.address.findFirst({
      where: {
        id: params.id,
        userId: user.id
      }
    })

    if (!existingAddress) {
      return NextResponse.json(
        { error: 'Address not found' },
        { status: 404 }
      )
    }

    // Check if user has other addresses
    const userAddresses = await prisma.address.findMany({
      where: { userId: user.id }
    })

    if (userAddresses.length === 1) {
      return NextResponse.json(
        { error: 'Cannot delete the last address. You must have at least one address.' },
        { status: 400 }
      )
    }

    // If deleting main address, set another address as main
    if (existingAddress.isMain) {
      const otherAddress = userAddresses.find(addr => addr.id !== params.id)
      if (otherAddress) {
        await prisma.address.update({
          where: { id: otherAddress.id },
          data: { isMain: true }
        })
      }
    }

    // Delete the address
    await prisma.address.delete({
      where: {
        id: params.id
      }
    })

    console.log('Address API: Address deleted successfully:', params.id)
    return NextResponse.json({
      success: true,
      message: 'Address deleted successfully'
    })

  } catch (error) {
    console.error('Delete address error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}