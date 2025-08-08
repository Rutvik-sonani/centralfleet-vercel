import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getAuth } from '@/lib/auth'

const prisma = new PrismaClient()

export async function PUT(request: NextRequest) {
  try {
    const { 
      firstName, 
      lastName, 
      company, 
      phone, 
      city, 
      province, 
      postalCode, 
      businessType, 
      taxId,
      addresses
    } = await request.json()

    // Get authenticated user
    const { user } = await getAuth()
    console.log('Profile Update API: Auth result:', user ? { id: user.id, email: user.email } : 'No user')

    if (!user) {
      console.log('Profile Update API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Convert user.id from string to integer for Prisma
    const userId = parseInt(user.id, 10)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400 }
      )
    }

    // Update user basic information
    const updatedUser = await prisma.user.update({
      where: {
        id: userId
      },
      data: {
        firstName: firstName || user.firstName,
        lastName: lastName || user.lastName,
        company: company || user.company
      }
    })

    // Handle address updates if provided
    if (addresses && Array.isArray(addresses)) {
      console.log('Profile Update API: Updating addresses:', addresses.length)
      
      // Get current addresses
      const currentAddresses = await prisma.address.findMany({
        where: { userId: userId }
      })

      // Delete addresses that are no longer in the list
      const addressIdsToKeep = addresses.filter(addr => addr.id && addr.id.startsWith('addr-')).map(addr => addr.id)
      const addressesToDelete = currentAddresses.filter(addr => 
        !addressIdsToKeep.includes(addr.id) && 
        !addresses.some(newAddr => newAddr.id === addr.id)
      )

      for (const addrToDelete of addressesToDelete) {
        await prisma.address.delete({
          where: { id: addrToDelete.id }
        })
      }

      // Reset all main addresses first if we have a new main
      const newMainAddress = addresses.find(addr => addr.isMain)
      if (newMainAddress) {
        await prisma.address.updateMany({
          where: { userId: userId },
          data: { isMain: false }
        })
      }

      // Update or create addresses
      for (const addressData of addresses) {
        if (addressData.id && !addressData.id.startsWith('addr-')) {
          // Update existing address
          await prisma.address.update({
            where: { id: addressData.id },
            data: {
              name: addressData.name,
              address: addressData.address,
              isMain: addressData.isMain || false,
              placeDetails: addressData.placeDetails || null
            }
          })
        } else {
          // Create new address
          await prisma.address.create({
            data: {
              userId: userId,
              name: addressData.name,
              address: addressData.address,
              isMain: addressData.isMain || false,
              placeDetails: addressData.placeDetails || null
            }
          })
        }
      }
    }

    // Get updated user with addresses
    const finalUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        addresses: {
          orderBy: [
            { isMain: 'desc' },
            { createdAt: 'asc' }
          ]
        }
      }
    })

    return NextResponse.json({
      success: true,
      user: {
        id: finalUser?.id,
        email: finalUser?.email,
        firstName: finalUser?.firstName,
        lastName: finalUser?.lastName,
        company: finalUser?.company,
        role: finalUser?.role,
        addresses: finalUser?.addresses?.map(addr => ({
          id: addr.id,
          name: addr.name,
          address: addr.address,
          isMain: addr.isMain,
          placeDetails: addr.placeDetails
        })) || []
      },
      message: 'Profile updated successfully'
    })

  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}