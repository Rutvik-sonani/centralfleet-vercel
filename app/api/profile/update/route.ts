import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getAuth } from '@/lib/auth'
import pool from '@/lib/db'
import { validateNotificationPreferences } from '@/lib/types/notification-preferences'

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
      addresses,
      billingAddress,
      notificationPreferences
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

    // Handle billing address update only
    if (billingAddress) {
      console.log('Profile Update API: Updating billing address only')
      
      // Validate billing address data
      const validationErrors = []
      
      // Required field validation
      if (!billingAddress.fullName || billingAddress.fullName.trim().length === 0) {
        validationErrors.push('Full name is required')
      }
      
      if (!billingAddress.address || billingAddress.address.trim().length === 0) {
        validationErrors.push('Address is required')
      }
      
      if (!billingAddress.city || billingAddress.city.trim().length === 0) {
        validationErrors.push('City is required')
      }
      
      if (!billingAddress.province || billingAddress.province.trim().length === 0) {
        validationErrors.push('Province is required')
      }
      
      if (!billingAddress.postalCode || billingAddress.postalCode.trim().length === 0) {
        validationErrors.push('Postal code is required')
      }
      
      if (!billingAddress.country || billingAddress.country.trim().length === 0) {
        validationErrors.push('Country is required')
      }
      
      // Format validation
      if (billingAddress.fullName && billingAddress.fullName.length > 100) {
        validationErrors.push('Full name must be less than 100 characters')
      }
      
      if (billingAddress.address && billingAddress.address.length > 200) {
        validationErrors.push('Address must be less than 200 characters')
      }
      
      if (billingAddress.city && billingAddress.city.length > 50) {
        validationErrors.push('City must be less than 50 characters')
      }
      
      // Canadian postal code validation
      if (billingAddress.country === 'Canada' && billingAddress.postalCode) {
        const canadianPostalRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/
        if (!canadianPostalRegex.test(billingAddress.postalCode)) {
          validationErrors.push('Please enter a valid Canadian postal code (e.g., A1A 1A1)')
        }
      }
      
      // US ZIP code validation
      if (billingAddress.country === 'United States' && billingAddress.postalCode) {
        const usZipRegex = /^\d{5}(-\d{4})?$/
        if (!usZipRegex.test(billingAddress.postalCode)) {
          validationErrors.push('Please enter a valid US ZIP code (e.g., 12345 or 12345-6789)')
        }
      }
      
      // Province validation for Canada
      if (billingAddress.country === 'Canada' && billingAddress.province) {
        const canadianProvinces = ['AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'ON', 'PE', 'QC', 'SK', 'NT', 'NU', 'YT']
        if (!canadianProvinces.includes(billingAddress.province)) {
          validationErrors.push('Please select a valid Canadian province or territory')
        }
      }
      
      // Return validation errors if any
      if (validationErrors.length > 0) {
        console.log('Billing address validation errors:', validationErrors)
        return NextResponse.json(
          { error: validationErrors.join(', ') },
          { status: 400 }
        )
      }
      
      // Sanitize and format data before saving
      const sanitizedBillingAddress = {
        fullName: billingAddress.fullName.trim(),
        address: billingAddress.address.trim(),
        city: billingAddress.city.trim(),
        province: billingAddress.province.trim().toUpperCase(),
        postalCode: billingAddress.postalCode.trim().toUpperCase(),
        country: billingAddress.country.trim()
      }
      
      // Update billing address using Prisma (avoids enum issues)
      await prisma.user.update({
        where: { id: userId },
        data: {
          billingAddress: sanitizedBillingAddress,
          updatedAt: new Date()
        }
      })
      
      console.log('Billing address updated successfully:', sanitizedBillingAddress)
      
    } else if (notificationPreferences) {
      // Handle notification preferences update only
      console.log('Profile Update API: Updating notification preferences only')
      
      const validatedPreferences = validateNotificationPreferences(notificationPreferences)
      
      await prisma.user.update({
        where: { id: userId },
        data: {
          notificationPreferences: validatedPreferences,
          updatedAt: new Date()
        }
      })
      
      console.log('Notification preferences updated successfully:', validatedPreferences)
      
    } else {
      // Map businessType form values to CustomerType database values (lowercase enum values)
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

      // Update user basic information using Prisma to handle JSON field
      const updateData: any = {
        firstName: firstName || user.firstName,
        lastName: lastName || user.lastName,
        company: company || user.company,
        phone: phone || user.phone,
        address: address || user.address,
        customerType: customerType as any,
        contactPerson: taxId || user.contactPerson, // Store taxId in contactPerson field temporarily
        updatedAt: new Date()
      }
      
      // Add notification preferences if provided
      if (notificationPreferences) {
        updateData.notificationPreferences = validateNotificationPreferences(notificationPreferences)
      }
      
      await prisma.user.update({
        where: { id: userId },
        data: updateData
      })
    }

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
        const addressId = 'addr-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9)
        await pool.query(
          `INSERT INTO addresses (id, user_id, name, address, is_personal, is_main, place_details, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
          [addressId, userId, "Personal Address", address, true, false, placeDetailsJson]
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
          // Update existing address using raw SQL
          await pool.query(
            `UPDATE addresses 
             SET name = $1, address = $2, is_main = $3, contact_person = $4, contact_phone = $5, place_details = $6, updated_at = NOW()
             WHERE id = $7`,
            [
              addressData.name,
              addressData.address,
              addressData.isMain || false,
              addressData.contactPerson || null,
              addressData.contactPhone || null,
              addressData.placeDetails ? JSON.stringify(addressData.placeDetails) : null,
              addressData.id
            ]
          )
        } else {
          // Create new address using raw SQL
          const newAddressId = 'addr-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9)
          await pool.query(
            `INSERT INTO addresses (id, user_id, name, address, is_main, contact_person, contact_phone, place_details, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())`,
            [
              newAddressId,
              userId,
              addressData.name,
              addressData.address,
              addressData.isMain || false,
              addressData.contactPerson || null,
              addressData.contactPhone || null,
              addressData.placeDetails ? JSON.stringify(addressData.placeDetails) : null
            ]
          )
        }
      }
    }

    // Get updated user
    const finalUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    // Get addresses with contact fields using raw SQL
    const addressesResult = await pool.query(
      `SELECT id, name, address, is_main as "isMain", contact_person as "contactPerson", contact_phone as "contactPhone", place_details as "placeDetails"
       FROM addresses 
       WHERE user_id = $1 
       ORDER BY is_main DESC, created_at ASC`,
      [userId]
    )
    const userAddresses = addressesResult.rows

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
        billingAddress: finalUser?.billingAddress,
        notificationPreferences: finalUser?.notificationPreferences,
        addresses: userAddresses || []
      },
      message: billingAddress ? 'Billing address updated successfully' : 'Profile updated successfully'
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