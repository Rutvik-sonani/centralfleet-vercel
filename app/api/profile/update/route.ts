import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
import { validateNotificationPreferences } from '@/lib/types/notification-preferences'
import { zohoBooksService } from '@/lib/services/zoho-books-service'

export async function PUT(request: NextRequest) {
  try {
    const requestBody = await request.json()
    console.log('Profile Update API: Request body received:', JSON.stringify(requestBody, null, 2))
    
    const { 
      firstName, 
      lastName, 
      email,
      company, 
      phone, 
      address,
      addressPlaceDetails,
      businessType, 
      taxId,
      addresses,
      billingAddress,
      notificationPreferences
    } = requestBody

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

    // Resolve active organization for org-scoped profile fields (like company name)
    const currentUserRecord = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        organizationId: true,
        organizationName: true,
        company: true,
        notificationPreferences: true
      }
    })

    const preferredOrgIdRaw = (currentUserRecord?.notificationPreferences as any)?.activeOrganizationId
    const preferredOrgId = preferredOrgIdRaw ? parseInt(String(preferredOrgIdRaw), 10) : null
    const activeOrganizationId =
      (preferredOrgId && !Number.isNaN(preferredOrgId) ? preferredOrgId : null) ??
      (currentUserRecord?.organizationId ? parseInt(String(currentUserRecord.organizationId), 10) : null)
    const activeOrganizationScopeId = String(activeOrganizationId || currentUserRecord?.organizationId || user.organizationId || "")
    const withAddressOrganization = (placeDetails: any) => {
      const base =
        placeDetails && typeof placeDetails === 'object' && !Array.isArray(placeDetails)
          ? { ...placeDetails }
          : {}
      return {
        ...base,
        __organizationId: activeOrganizationScopeId
      }
    }
    const activeOrganization = activeOrganizationId
      ? await (prisma as any).organization.findUnique({
          where: { id: activeOrganizationId },
          select: { id: true, primaryUserId: true }
        })
      : null
    const addressOwnerUserId = activeOrganization?.primaryUserId
      ? parseInt(String(activeOrganization.primaryUserId), 10)
      : userId
    const isAddressForActiveOrganization = (placeDetails: any) => {
      if (!placeDetails || typeof placeDetails !== 'object' || Array.isArray(placeDetails)) return true
      const scopedOrgId = (placeDetails as any).__organizationId
      if (!scopedOrgId) return true
      return String(scopedOrgId) === activeOrganizationScopeId
    }
    const profileOwnerUserId = addressOwnerUserId
    const profileOwnerUser = await prisma.user.findUnique({
      where: { id: profileOwnerUserId }
    })

    // Handle billing address update only
    if (billingAddress) {
      console.log('Profile Update API: Taking billing address branch')
      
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
      const updatedUser = await prisma.user.update({
        where: { id: profileOwnerUserId },
        data: {
          billingAddress: sanitizedBillingAddress,
          updatedAt: new Date()
        }
      })
      
      console.log('Billing address updated successfully:', sanitizedBillingAddress)

      // Update Zoho Books contact with billing address if user has a Zoho contact ID
      if (updatedUser.zohoContactId) {
        try {
          console.log('Updating Zoho Books contact billing address:', updatedUser.zohoContactId);
          const zohoResult = await zohoBooksService.updateContactFromUser(
            updatedUser.zohoContactId,
            {
              firstName: updatedUser.firstName,
              lastName: updatedUser.lastName,
              email: updatedUser.email,
              company: updatedUser.company,
              phone: updatedUser.phone,
              billingAddress: sanitizedBillingAddress,
            }
          );

          // Update user with new billing address ID if different
          if (zohoResult.billingAddressId && zohoResult.billingAddressId !== updatedUser.zohoBillingAddressId) {
            await prisma.user.update({
              where: { id: profileOwnerUserId },
              data: {
                zohoBillingAddressId: zohoResult.billingAddressId,
              },
            });
          }
          if (zohoResult.contactId && zohoResult.contactId !== updatedUser.zohoContactId) {
            await prisma.user.update({
              where: { id: profileOwnerUserId },
              data: {
                zohoContactId: zohoResult.contactId,
              },
            });
          }

          console.log('Successfully updated Zoho Books contact billing address');
        } catch (zohoError) {
          console.error('Failed to update Zoho Books contact billing address (continuing):', zohoError);
          // Continue even if Zoho update fails
        }
      } else if (updatedUser.role === 'CUSTOMER') {
        // If user doesn't have a Zoho contact ID, create one
        try {
          console.log('Creating Zoho Books contact for existing user:', updatedUser.email);
          const zohoResult = await zohoBooksService.createContactFromUser({
            firstName: updatedUser.firstName,
            lastName: updatedUser.lastName,
            email: updatedUser.email,
            company: updatedUser.company,
            phone: updatedUser.phone,
            billingAddress: sanitizedBillingAddress,
          });

          // Update user with Zoho contact ID
          await prisma.user.update({
            where: { id: profileOwnerUserId },
            data: {
              zohoContactId: zohoResult.contactId,
              zohoBillingAddressId: zohoResult.billingAddressId,
            },
          });

          console.log('Successfully created Zoho Books contact for existing user:', zohoResult.contactId);
        } catch (zohoError) {
          console.error('Failed to create Zoho Books contact for existing user (continuing):', zohoError);
          // Continue even if Zoho creation fails
        }
      }
      
    } else if (notificationPreferences && !firstName && !lastName && !company && !phone && !address && !businessType && !taxId && !addresses) {
      // Handle notification preferences update only (when no other fields are provided)
      console.log('Profile Update API: Taking notification preferences only branch')
      
      const validatedPreferences = validateNotificationPreferences(notificationPreferences)
      
      await prisma.user.update({
        where: { id: userId },
        data: {
          notificationPreferences: validatedPreferences as any,
          updatedAt: new Date()
        }
      })
      
      console.log('Notification preferences updated successfully:', validatedPreferences)
      
    } else {
      console.log('Profile Update API: Taking general profile update branch')
      console.log('Profile Update API: Received fields:', {
        firstName: firstName ? 'provided' : 'not provided',
        lastName: lastName ? 'provided' : 'not provided',
        email: email ? 'provided' : 'not provided',
        company: company ? 'provided' : 'not provided',
        phone: phone ? 'provided' : 'not provided',
        address: address ? 'provided' : 'not provided',
        businessType: businessType ? 'provided' : 'not provided',
        taxId: taxId ? 'provided' : 'not provided',
        addresses: addresses ? `${addresses.length} addresses` : 'not provided',
        notificationPreferences: notificationPreferences ? 'provided' : 'not provided'
      })
      
      // Map businessType form values to CustomerType database values (uppercase enum values)
      let customerType: string = profileOwnerUser?.customerType || user.customerType || "INDIVIDUAL" // Keep existing if not provided
      if (businessType) {
        console.log('Profile Update API: Converting businessType:', businessType, 'to customerType')
        switch (businessType) {
          case "auto_dealer":
          case "dealership":
            customerType = "DEALERSHIP"
            break
          case "individual":
            customerType = "INDIVIDUAL"
            break
          case "fleet_manager":
          case "rental_company":
          case "fleet":
            customerType = "FLEET"
            break
          default:
            customerType = "INDIVIDUAL" // Default fallback
        }
        console.log('Profile Update API: Final customerType:', customerType)
      }

      // Check if email is being changed and if new email already exists
      if (email && email !== (profileOwnerUser?.email || user.email)) {
        console.log('Profile Update API: Email is being changed from', profileOwnerUser?.email || user.email, 'to', email)
        
        // Check if new email already exists
        const existingUser = await prisma.user.findUnique({
          where: { email: email }
        })
        
        if (existingUser) {
          console.log('Profile Update API: Email already exists:', email)
          return NextResponse.json(
            { error: 'Email already exists. Please use a different email address.' },
            { status: 400 }
          )
        }
        
        console.log('Profile Update API: Email is available for use')
      }

      // Update user basic information using Prisma to handle JSON field
      const updateData: any = {
        firstName: firstName || profileOwnerUser?.firstName || user.firstName,
        lastName: lastName || profileOwnerUser?.lastName || user.lastName,
        email: email || profileOwnerUser?.email || user.email, // Include email from request
        // Company display is organization-scoped; keep user-level company untouched here.
        company: currentUserRecord?.company || profileOwnerUser?.company || user.company,
        phone: phone || profileOwnerUser?.phone || user.phone,
        address: address || profileOwnerUser?.address || user.address,
        customerType: customerType as any,
        contactPerson: taxId || profileOwnerUser?.contactPerson || user.contactPerson, // Store taxId in contactPerson field temporarily
        updatedAt: new Date()
      }
      
      console.log('Profile Update API: Update data to be sent to Prisma:', JSON.stringify(updateData, null, 2))
      console.log('Profile Update API: Address field value:', address)
      console.log('Profile Update API: Address place details:', addressPlaceDetails ? 'provided' : 'not provided')
      
      // Add notification preferences if provided
      if (notificationPreferences) {
        console.log('Profile Update API: Adding notification preferences to update data')
        updateData.notificationPreferences = validateNotificationPreferences(notificationPreferences) as any
      }
      
      console.log('Profile Update API: About to update user with ID:', userId)
      const basicInfoUpdatedUser = await prisma.user.update({
        where: { id: profileOwnerUserId },
        data: updateData
      })

      // Persist company changes on the active organization (org-scoped company info).
      if (company && activeOrganizationId) {
        const orgMembership = await (prisma as any).organizationMembership.findFirst({
          where: {
            userId,
            organizationId: activeOrganizationId,
            portalStatus: 'ACTIVE'
          },
          select: { organizationId: true }
        })

        if (orgMembership) {
          await (prisma as any).organization.update({
            where: { id: activeOrganizationId },
            data: { name: company.trim() }
          })
        }
      }
      console.log('Profile Update API: User basic info updated successfully:', {
        id: basicInfoUpdatedUser.id,
        firstName: basicInfoUpdatedUser.firstName,
        lastName: basicInfoUpdatedUser.lastName,
        email: basicInfoUpdatedUser.email,
        company: basicInfoUpdatedUser.company,
        phone: basicInfoUpdatedUser.phone,
        address: basicInfoUpdatedUser.address,
        customerType: basicInfoUpdatedUser.customerType
      })

      // Update Zoho Books contact with basic info changes if user has a Zoho contact ID
      if (basicInfoUpdatedUser.zohoContactId && (firstName || lastName || company || phone)) {
        try {
          console.log('Updating Zoho Books contact basic info:', basicInfoUpdatedUser.zohoContactId);
          const zohoResult = await zohoBooksService.updateContactFromUser(
            basicInfoUpdatedUser.zohoContactId,
            {
              firstName: basicInfoUpdatedUser.firstName,
              lastName: basicInfoUpdatedUser.lastName,
              email: basicInfoUpdatedUser.email,
              company: company?.trim() || basicInfoUpdatedUser.company,
              phone: basicInfoUpdatedUser.phone,
              billingAddress: basicInfoUpdatedUser.billingAddress as any,
            }
          );

          if (zohoResult.contactId && zohoResult.contactId !== basicInfoUpdatedUser.zohoContactId) {
            await prisma.user.update({
              where: { id: profileOwnerUserId },
              data: {
                zohoContactId: zohoResult.contactId,
              },
            });
          }
          if (zohoResult.billingAddressId && zohoResult.billingAddressId !== basicInfoUpdatedUser.zohoBillingAddressId) {
            await prisma.user.update({
              where: { id: profileOwnerUserId },
              data: {
                zohoBillingAddressId: zohoResult.billingAddressId,
              },
            });
          }

          console.log('Successfully updated Zoho Books contact basic info');
        } catch (zohoError) {
          console.error('Failed to update Zoho Books contact basic info (continuing):', zohoError);
          // Continue even if Zoho update fails
        }
      }
    }

    // Get updated user for response
    const updatedUser = await prisma.user.findUnique({
      where: { id: profileOwnerUserId }
    })

    // Handle personal address with Google Maps details (create/update in addresses table)
    if (address) {
      console.log('Profile Update API: Processing personal address:', address)
      
      // Create/update personal address in addresses table
      const existingPersonalAddresses = await prisma.address.findMany({
        where: {
          userId: addressOwnerUserId,
          isPersonal: true
        },
        select: { id: true, placeDetails: true },
        orderBy: { createdAt: 'desc' }
      })
      const scopedPersonalAddress = existingPersonalAddresses.find((addr: any) =>
        isAddressForActiveOrganization(addr?.placeDetails)
      )
      const hasScopedPersonalAddress = !!scopedPersonalAddress

      if (hasScopedPersonalAddress) {
        // Update existing personal address
        await prisma.address.update({
          where: { id: (scopedPersonalAddress as any).id },
          data: {
            name: "Personal Address",
            address: address,
            placeDetails: withAddressOrganization(addressPlaceDetails),
            updatedAt: new Date()
          }
        })
        console.log('Profile Update API: Updated existing personal address record')
      } else {
        // Create new personal address
        await prisma.address.create({
          data: {
            userId: addressOwnerUserId,
            name: "Personal Address",
            address: address,
            isPersonal: true,
            isMain: false,
            placeDetails: withAddressOrganization(addressPlaceDetails)
          }
        })
        console.log('Profile Update API: Created new personal address record')
      }
    }

    // Handle address updates if provided
    if (addresses && Array.isArray(addresses)) {
      try {
        console.log('Profile Update API: Updating addresses:', addresses.length)
        console.log('Profile Update API: Address data:', JSON.stringify(addresses, null, 2))
        
        // Get current addresses
        const currentAddresses = await prisma.address.findMany({
          where: { userId: addressOwnerUserId }
        })
        const scopedCurrentAddresses = currentAddresses.filter((addr: any) =>
          isAddressForActiveOrganization(addr?.placeDetails)
        )

        // Delete addresses that are no longer in the list
        const addressIdsToKeep = addresses.filter(addr => addr.id && addr.id.startsWith('addr-')).map(addr => addr.id)
        const addressesToDelete = scopedCurrentAddresses.filter(addr => 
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
          const scopedAddressIds = scopedCurrentAddresses.map((addr: any) => addr.id)
          if (scopedAddressIds.length > 0) {
          await prisma.address.updateMany({
            where: { id: { in: scopedAddressIds } },
            data: { isMain: false }
          })
          }
        }

        // Update or create addresses
        for (const addressData of addresses) {
          try {
            if (addressData.id && !addressData.id.startsWith('addr-')) {
              // Update existing address using Prisma
              console.log('Profile Update API: Updating existing address:', addressData.id)
              await prisma.address.update({
                where: { id: addressData.id },
                data: {
                  name: addressData.name,
                  address: addressData.address,
                  isMain: addressData.isMain || false,
                  isPersonal: addressData.isPersonal || false,
                  contactPerson: addressData.contactPerson || null,
                  contactPhone: addressData.contactPhone || null,
                  placeDetails: withAddressOrganization(addressData.placeDetails),
                  updatedAt: new Date()
                }
              })
            } else {
              // Create new address using Prisma
              console.log('Profile Update API: Creating new address for user:', userId)
              console.log('Profile Update API: Address data to create:', JSON.stringify(addressData, null, 2))
              
              const newAddress = await prisma.address.create({
                data: {
                  userId: addressOwnerUserId,
                  name: addressData.name,
                  address: addressData.address,
                  isMain: addressData.isMain || false,
                  isPersonal: addressData.isPersonal || false,
                  contactPerson: addressData.contactPerson || null,
                  contactPhone: addressData.contactPhone || null,
                  placeDetails: withAddressOrganization(addressData.placeDetails)
                }
              })
              console.log('Profile Update API: Address created successfully:', newAddress.id)
            }
          } catch (addressError) {
            console.error('Profile Update API: Error processing address:', addressError)
            console.error('Profile Update API: Address data that failed:', JSON.stringify(addressData, null, 2))
            throw addressError
          }
        }
      } catch (addressProcessingError) {
        console.error('Profile Update API: Error in address processing section:', addressProcessingError)
        throw addressProcessingError
      }
    }

    // Get updated user
    console.log('Profile Update API: Fetching final user data for response')
    const finalUser = await prisma.user.findUnique({
      where: { id: profileOwnerUserId }
    })

    // Return org-scoped company in profile response, based on active organization.
    let resolvedCompanyName = finalUser?.company || ''
    if (activeOrganizationId) {
      const activeOrganization = await (prisma as any).organization.findUnique({
        where: { id: activeOrganizationId },
        select: { name: true }
      })
      resolvedCompanyName = activeOrganization?.name || resolvedCompanyName
    }
    console.log('Profile Update API: Final user data from database:', {
      id: finalUser?.id,
      firstName: finalUser?.firstName,
      lastName: finalUser?.lastName,
      email: finalUser?.email,
      company: finalUser?.company,
      phone: finalUser?.phone,
      address: finalUser?.address,
      customerType: finalUser?.customerType
    })

    // Get addresses with contact fields using Prisma
    const allUserAddresses = await prisma.address.findMany({
      where: { userId: addressOwnerUserId },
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
    const userAddresses = allUserAddresses.filter((addr: any) =>
      isAddressForActiveOrganization(addr?.placeDetails)
    )
    console.log('Profile Update API: User addresses:', userAddresses.length, 'addresses found')

    const responseData = {
      success: true,
      user: {
        id: finalUser?.id,
        email: finalUser?.email,
        firstName: finalUser?.firstName,
        lastName: finalUser?.lastName,
        company: resolvedCompanyName,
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
    }
    
    console.log('Profile Update API: Sending response:', JSON.stringify(responseData, null, 2))
    return NextResponse.json(responseData)

  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}