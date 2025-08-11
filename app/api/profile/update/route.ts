import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getAuth } from '@/lib/auth'
import pool from '@/lib/db'

const prisma = new PrismaClient()

export async function PUT(request: NextRequest) {
  try {
    const { 
      firstName, 
      lastName, 
      company, 
      phone, 
      address,
      addressPlaceDetails,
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

    // Map businessType form values to CustomerType database values (lowercase mapped values)
    let customerType: string = user.customerType || "individual" // Keep existing if not provided
    if (businessType) {
      switch (businessType) {
        case "auto_dealer":
        case "dealership":
          customerType = "dealership"
          break
        case "individual":
          customerType = "individual"
          break
        case "fleet_manager":
        case "rental_company":
        case "fleet":
          customerType = "fleet"
          break
        default:
          customerType = "individual" // Default fallback
      }
    }

    // Update user basic information using raw SQL to handle taxId
    await pool.query(
      `UPDATE users 
       SET first_name = $1, last_name = $2, company = $3, phone = $4, address = $5, customer_type = $6, contact_person = $7, updated_at = NOW()
       WHERE id = $8`,
      [
        firstName || user.firstName,
        lastName || user.lastName, 
        company || user.company,
        phone || user.phone,
        address || user.address,
        customerType,
        taxId || user.contactPerson, // Store taxId in contactPerson field temporarily
        userId
      ]
    )

    // Get updated user for response
    const updatedUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    // Handle personal address with Google Maps details
    if (address) {
      // Find existing personal address using raw SQL
      const existingPersonalAddressResult = await pool.query(
        `SELECT id FROM addresses WHERE user_id = $1 AND is_personal = true LIMIT 1`,
        [userId]
      )

      const placeDetailsJson = addressPlaceDetails ? JSON.stringify(addressPlaceDetails) : null

      if (existingPersonalAddressResult.rows.length > 0) {
        // Update existing personal address
        const addressId = existingPersonalAddressResult.rows[0].id
        await pool.query(
          `UPDATE addresses 
           SET name = $1, address = $2, place_details = $3, updated_at = NOW() 
           WHERE id = $4`,
          ["Personal Address", address, placeDetailsJson, addressId]
        )
      } else {
        // Create new personal address
        await pool.query(
          `INSERT INTO addresses (user_id, name, address, is_personal, is_main, place_details, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
          [userId, "Personal Address", address, true, false, placeDetailsJson]
        )
      }
    }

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
        phone: finalUser?.phone,
        address: finalUser?.address,
        customerType: finalUser?.customerType,
        taxId: finalUser?.contactPerson, // Return taxId from contactPerson field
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