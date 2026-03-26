import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    
    // Extract the carrier data
    const {
      id,
      name,
      dotNumber,
      mcNumber,
      businessType,
      yearEstablished,
      contactName,
      contactTitle,
      contactEmail,
      contactPhone,
      streetAddress,
      city,
      province,
      postalCode,
      country,
      equipmentTypes,
      coverageAreas,
      specialties,
      certifications,
      capacity,
      insuranceCompany,
      liabilityCoverage,
      cargoCoverage,
      autoCoverage,
      insuranceExpiry,
      paymentTerms,
      creditScore,
      ratePerMile,
      rating,
      performanceScore,
      totalLoads,
      activeLoads,
      availableCapacity,
      onTimeRate,
      damageClaimRate,
      avgResponseTime,
      status,
      preferred,
      verified,
      joinedDate,
      notes,
      additionalContacts
    } = data

    let zohoVendorId: string | null = null
    try {
      const zohoVendor = await zohoBooksService.createVendorFromCarrier({
        name,
        contactName,
        contactEmail,
        contactPhone,
        streetAddress,
        city,
        province,
        postalCode,
        country: country || 'Canada',
      })
      zohoVendorId = zohoVendor.vendorId
      await logZohoSyncEvent({
        entity: 'carrier_vendor_create',
        status: 'success',
        message: 'Carrier synced to Zoho vendor successfully',
        metadata: {
          carrierName: name,
          carrierEmail: contactEmail,
          zohoVendorId,
          source: 'api/carriers',
        },
      })
    } catch (zohoError) {
      await logZohoSyncEvent({
        entity: 'carrier_vendor_create',
        status: 'error',
        message: 'Failed to sync carrier to Zoho vendor',
        metadata: {
          carrierName: name,
          carrierEmail: contactEmail,
          source: 'api/carriers',
          error: zohoError instanceof Error ? zohoError.message : String(zohoError),
        },
      })
    }

    // Create the carrier
    const carrier = await prisma.carrier.create({
      data: {
        id: id,
        name: name,
        dotNumber: dotNumber,
        mcNumber: mcNumber,
        businessType: businessType || "Corporation",
        yearEstablished: yearEstablished || new Date().getFullYear(),
        
        // Primary Contact Information
        contactName: contactName,
        contactTitle: contactTitle || "",
        contactEmail: contactEmail,
        contactPhone: contactPhone,
        contactMobile: "",
        
        // Address Information
        streetAddress: streetAddress,
        city: city,
        province: province,
        postalCode: postalCode,
        country: country || "Canada",
        
        // Equipment and Coverage (stored as JSON arrays)
        equipmentTypes: equipmentTypes || [],
        coverageAreas: coverageAreas || [],
        specialties: specialties || [],
        certifications: certifications || ["DOT Compliant"],
        capacity: capacity || 0,
        
        // Insurance Information
        insuranceCompany: insuranceCompany || "TBD",
        liabilityCoverage: liabilityCoverage || "TBD",
        cargoCoverage: cargoCoverage || "TBD",
        autoCoverage: autoCoverage || "TBD",
        insuranceExpiry: new Date(insuranceExpiry) || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        
        // Financial Information
        paymentTerms: paymentTerms || "Net 30",
        creditScore: creditScore || "Unrated",
        ratePerMile: ratePerMile || 0,
        
        // Performance Metrics
        rating: rating || 0,
        performanceScore: performanceScore || 0,
        totalLoads: totalLoads || 0,
        activeLoads: activeLoads || 0,
        availableCapacity: availableCapacity || 0,
        onTimeRate: onTimeRate || 0,
        damageClaimRate: damageClaimRate || 0,
        avgResponseTime: avgResponseTime || 0,
        
        // Status and Flags
        status: status === "PENDING" ? "PENDING" : "ACTIVE",
        preferred: preferred || false,
        verified: verified || false,
        
        // Important Dates
        joinedDate: new Date(joinedDate) || new Date(),
        
        // Notes
        notes: notes || "",
        carrierExternalId: zohoVendorId || undefined,
      }
    })

    // Create additional contacts if any
    if (additionalContacts && additionalContacts.length > 0) {
      for (const contact of additionalContacts) {
        if (contact.name && contact.email) {
          await prisma.carrierContact.create({
            data: {
              carrierId: carrier.id,
              name: contact.name,
              title: contact.title || "",
              email: contact.email,
              phone: contact.phone || "",
              type: "SECONDARY",
              status: "ACTIVE",
              isPrimary: false,
              preferredContact: "EMAIL"
            }
          })
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Carrier created successfully',
      carrier: {
        id: carrier.id,
        name: carrier.name,
        dotNumber: carrier.dotNumber,
        status: carrier.status
      }
    })

  } catch (error) {
    console.error('Error creating carrier:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const carriers = await prisma.carrier.findMany({
      select: {
        id: true,
        name: true,
        dotNumber: true,
        mcNumber: true,
        contactName: true,
        contactEmail: true,
        contactPhone: true,
        city: true,
        province: true,
        status: true,
        preferred: true,
        verified: true,
        rating: true,
        totalLoads: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({
      success: true,
      carriers: carriers
    })

  } catch (error) {
    console.error('Error fetching carriers:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}