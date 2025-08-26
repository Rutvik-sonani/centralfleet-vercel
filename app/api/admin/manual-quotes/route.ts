import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

// POST /api/admin/manual-quotes - Create a manual carrier quote without requiring a carrier request
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const body = await request.json()
    const {
      quoteId, // Can be string ID like QTE-20250723-0001 or numeric
      carrierId,
      carrierAmount,
      customerAmount,
      estimatedPickupDate,
      estimatedDeliveryDate,
      transitDays,
      transportType,
      paymentTerms,
      validUntil,
      responseMessage,
      adminId,
      adminNotes
    } = body

    console.log('Creating manual quote with data:', body)

    // Validate required fields
    if (!quoteId || !carrierId || !carrierAmount || !customerAmount) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Quote ID, carrier ID, carrier amount, and customer amount are required' 
        },
        { status: 400 }
      )
    }

    // Get the quote (handle both string and numeric IDs)
    let quote
    if (isNaN(parseInt(quoteId))) {
      // String format like QTE-20250723-0001
      quote = await prisma.quote.findUnique({
        where: { quoteId: quoteId },
        select: { id: true, quoteId: true }
      })
    } else {
      // Numeric ID
      quote = await prisma.quote.findUnique({
        where: { id: parseInt(quoteId) },
        select: { id: true, quoteId: true }
      })
    }

    if (!quote) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Quote not found' 
        },
        { status: 404 }
      )
    }

    // Verify carrier exists
    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId },
      select: { id: true, name: true }
    })

    if (!carrier) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Carrier not found' 
        },
        { status: 404 }
      )
    }

    // Calculate margin
    const calculatedMargin = parseFloat(customerAmount) - parseFloat(carrierAmount)
    const calculatedMarginPercentage = ((calculatedMargin / parseFloat(customerAmount)) * 100)

    // Check if a carrier request already exists for this quote and carrier
    let carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        quoteId: quote.id,
        carrierId: carrierId
      }
    })

    // If no request exists, create a dummy one for manual quotes (required by schema)
    if (!carrierRequest) {
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const requestCount = await prisma.carrierQuoteRequest.count({
        where: {
          requestId: {
            startsWith: `MQR-${today}-`
          }
        }
      })
      const manualRequestId = `MQR-${today}-${(requestCount + 1).toString().padStart(4, '0')}`

      carrierRequest = await prisma.carrierQuoteRequest.create({
        data: {
          requestId: manualRequestId,
          quoteId: quote.id,
          carrierId: carrierId,
          status: 'RESPONDED', // Mark as already responded since it's manual
          priority: 'NORMAL',
          requestMessage: 'Manual quote entry - no request sent',
          internalNotes: adminNotes || 'Manual quote entry',
          sentByAdminId: adminId ? parseInt(adminId) : 1,
          responseReceivedAt: new Date()
        }
      })
    }

    // Create the manual carrier quote linked to the dummy request
    const carrierQuote = await prisma.carrierQuote.create({
      data: {
        quoteId: quote.id,
        carrierId: carrierId,
        carrierRequestId: carrierRequest.id, // Link to carrier request (existing or newly created)
        carrierQuoteId: `MQ-${Date.now()}`, // Manual Quote ID
        status: 'RECEIVED',
        carrierAmount: parseFloat(carrierAmount),
        customerAmount: parseFloat(customerAmount),
        margin: calculatedMargin,
        marginPercentage: parseFloat(calculatedMarginPercentage.toFixed(2)),
        estimatedPickupDate: estimatedPickupDate ? new Date(estimatedPickupDate) : null,
        estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
        transitDays: transitDays ? transitDays.toString() : null,
        transportType: transportType?.toUpperCase() || 'OPEN',
        paymentTerms: paymentTerms || 'Net 30',
        validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days default
        responseMessage: responseMessage || 'Manual entry by admin',
        reviewedByAdminId: adminId ? parseInt(adminId) : null,
        reviewedAt: adminId ? new Date() : null,
        adminNotes: adminNotes || 'Manual quote entry'
      },
      include: {
        quote: {
          select: {
            quoteId: true
          }
        },
        carrier: {
          select: {
            name: true
          }
        }
      }
    })

    // Update quote status to SOURCING_RATES since we now have at least one carrier quote
    await prisma.quote.update({
      where: { id: quote.id },
      data: { 
        status: 'SOURCING_RATES',
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        id: carrierQuote.id,
        carrierQuoteId: carrierQuote.carrierQuoteId,
        carrierAmount: carrierQuote.carrierAmount,
        customerAmount: carrierQuote.customerAmount,
        margin: carrierQuote.margin,
        marginPercentage: carrierQuote.marginPercentage,
        receivedAt: carrierQuote.receivedAt,
        carrier: {
          id: carrierId,
          name: carrier.name
        }
      },
      message: `Successfully created manual quote from ${carrier.name} for ${quote.quoteId}`
    })

  } catch (error) {
    console.error('Error creating manual quote:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create manual quote',
        details: error.message 
      },
      { status: 500 }
    )
  }
}