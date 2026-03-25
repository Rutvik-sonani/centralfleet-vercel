import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

// GET /api/admin/carrier-requests/[requestId] - Get single carrier request details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { requestId } = await params

    const carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        OR: [
          { id: requestId },
          { requestId: requestId }
        ]
      },
      include: {
        quote: {
          include: {
            user: true,
            vehicles: true
          }
        },
        carrier: {
          include: {
            contacts: true
          }
        },
        contactPerson: true,
        sentByAdmin: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        lastActionByAdmin: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        carrierQuotes: {
          include: {
            contactPerson: true,
            reviewedByAdmin: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          },
          orderBy: {
            receivedAt: 'desc'
          }
        },
        followUps: {
          include: {
            sentByAdmin: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          },
          orderBy: {
            sentAt: 'desc'
          }
        }
      }
    })

    if (!carrierRequest) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Carrier request not found' 
        },
        { status: 404 }
      )
    }

    // Transform data
    const transformedRequest = {
      id: carrierRequest.id,
      requestId: carrierRequest.requestId,
      status: carrierRequest.status.toLowerCase(),
      priority: carrierRequest.priority.toLowerCase(),
      
      // Quote info
      quote: {
        id: carrierRequest.quote.id,
        quoteId: carrierRequest.quote.quoteId,
        customer: {
          id: carrierRequest.quote.user.id,
          name: `${carrierRequest.quote.user.firstName} ${carrierRequest.quote.user.lastName}`,
          company: carrierRequest.quote.user.company,
          email: carrierRequest.quote.user.email
        },
        route: {
          pickup: {
            address: carrierRequest.quote.pickupAddress,
            city: carrierRequest.quote.pickupCity,
            state: carrierRequest.quote.pickupState,
            zip: carrierRequest.quote.pickupZip,
            date: carrierRequest.quote.pickupDate,
            contact: carrierRequest.quote.pickupContactName,
            phone: carrierRequest.quote.pickupContactPhone,
            email: carrierRequest.quote.pickupContactEmail
          },
          delivery: {
            address: carrierRequest.quote.deliveryAddress,
            city: carrierRequest.quote.deliveryCity,
            state: carrierRequest.quote.deliveryState,
            zip: carrierRequest.quote.deliveryZip,
            date: carrierRequest.quote.deliveryDate,
            contact: carrierRequest.quote.deliveryContactName,
            phone: carrierRequest.quote.deliveryContactPhone,
            email: carrierRequest.quote.deliveryContactEmail
          }
        },
        vehicles: carrierRequest.quote.vehicles.map(v => ({
          id: v.id,
          year: v.year,
          make: v.make,
          model: v.model,
          vin: v.vin,
          condition: v.condition.toLowerCase(),
          transportType: v.transportType.toLowerCase()
        })),
        specialInstructions: carrierRequest.quote.specialInstructions
      },
      
      // Carrier info
      carrier: {
        id: carrierRequest.carrier.id,
        name: carrierRequest.carrier.name,
        rating: carrierRequest.carrier.rating,
        performanceScore: carrierRequest.carrier.performanceScore,
        totalLoads: carrierRequest.carrier.totalLoads,
        onTimeRate: carrierRequest.carrier.onTimeRate,
        contacts: carrierRequest.carrier.contacts.map(c => ({
          id: c.id,
          name: c.name,
          title: c.title,
          email: c.email,
          phone: c.phone,
          type: c.type.toLowerCase(),
          isPrimary: c.isPrimary
        }))
      },
      
      // Request details
      requestedAmount: carrierRequest.requestedAmount,
      maxAcceptableAmount: carrierRequest.maxAcceptableAmount,
      requestDeadline: carrierRequest.requestDeadline,
      pickupFlexibility: carrierRequest.pickupFlexibility,
      deliveryFlexibility: carrierRequest.deliveryFlexibility,
      requestMessage: carrierRequest.requestMessage,
      internalNotes: carrierRequest.internalNotes,
      
      // Contact info
      contactPerson: carrierRequest.contactPerson ? {
        id: carrierRequest.contactPerson.id,
        name: carrierRequest.contactPerson.name,
        title: carrierRequest.contactPerson.title,
        email: carrierRequest.contactPerson.email,
        phone: carrierRequest.contactPerson.phone
      } : null,
      
      // Timeline
      sentAt: carrierRequest.sentAt,
      responseReceivedAt: carrierRequest.responseReceivedAt,
      followUpCount: carrierRequest.followUpCount,
      lastFollowUpAt: carrierRequest.lastFollowUpAt,
      
      // Email tracking
      emailThreadId: carrierRequest.emailThreadId,
      emailStatus: carrierRequest.emailStatus?.toLowerCase() || null,
      emailSentAt: carrierRequest.emailSentAt,
      emailDelivered: carrierRequest.emailDelivered,
      emailOpened: carrierRequest.emailOpened,
      
      // Admin info
      sentBy: carrierRequest.sentByAdmin,
      lastActionBy: carrierRequest.lastActionByAdmin,
      
      // Responses
      quotes: carrierRequest.carrierQuotes.map(quote => ({
        id: quote.id,
        carrierQuoteId: quote.carrierQuoteId,
        status: quote.status.toLowerCase(),
        carrierAmount: quote.carrierAmount,
        customerAmount: quote.customerAmount,
        margin: quote.margin,
        marginPercentage: quote.marginPercentage,
        estimatedPickupDate: quote.estimatedPickupDate,
        estimatedDeliveryDate: quote.estimatedDeliveryDate,
        transitDays: quote.transitDays,
        transportType: quote.transportType?.toLowerCase(),
        paymentTerms: quote.paymentTerms,
        validUntil: quote.validUntil,
        responseMessage: quote.responseMessage,
        attachmentUrls: quote.attachmentUrls,
        contactPerson: quote.contactPerson,
        receivedAt: quote.receivedAt,
        reviewedAt: quote.reviewedAt,
        reviewedBy: quote.reviewedByAdmin,
        adminNotes: quote.adminNotes,
        selectedForCustomer: quote.selectedForCustomer,
        selectedAt: quote.selectedAt
      })),
      
      // Follow-ups
      followUps: carrierRequest.followUps.map(followUp => ({
        id: followUp.id,
        type: followUp.type.toLowerCase(),
        method: followUp.method.toLowerCase(),
        subject: followUp.subject,
        message: followUp.message,
        sentAt: followUp.sentAt,
        responseReceived: followUp.responseReceived,
        responseReceivedAt: followUp.responseReceivedAt,
        sentBy: followUp.sentByAdmin,
        emailDelivered: followUp.emailDelivered
      }))
    }

    return NextResponse.json({
      success: true,
      data: transformedRequest
    })

  } catch (error) {
    console.error('Error fetching carrier request:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch carrier request',
        details: error.message 
      },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/carrier-requests/[requestId] - Update request status or send follow-up
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { requestId } = await params
    const body = await request.json()
    const { 
      action,
      status,
      followUp,
      adminId,
      internalNotes
    } = body

    // Use provided admin ID or default fallback (1) for development
    const finalAdminId = adminId || 1

    const carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        OR: [
          { id: requestId },
          { requestId: requestId }
        ]
      }
    })

    if (!carrierRequest) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Carrier request not found' 
        },
        { status: 404 }
      )
    }

    let updatedRequest

    if (action === 'update_status' && status) {
      // Update request status
      updatedRequest = await prisma.carrierQuoteRequest.update({
        where: { id: carrierRequest.id },
        data: {
          status: status.toUpperCase(),
          lastActionByAdminId: parseInt(finalAdminId),
          internalNotes: internalNotes || carrierRequest.internalNotes,
          updatedAt: new Date()
        }
      })

    } else if (action === 'send_follow_up' && followUp) {
      // Send follow-up
      const { type, method, subject, message } = followUp

      if (!type || !method || !message) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Follow-up type, method, and message are required' 
          },
          { status: 400 }
        )
      }

      // Create follow-up record
      await prisma.carrierRequestFollowUp.create({
        data: {
          carrierRequestId: carrierRequest.id,
          type: type.toUpperCase(),
          method: method.toUpperCase(),
          subject,
          message,
          sentByAdminId: parseInt(finalAdminId),
          emailDelivered: method.toLowerCase() === 'email' ? false : true
        }
      })

      // Update request
      updatedRequest = await prisma.carrierQuoteRequest.update({
        where: { id: carrierRequest.id },
        data: {
          followUpCount: { increment: 1 },
          lastFollowUpAt: new Date(),
          lastActionByAdminId: parseInt(adminId)
        }
      })

      // TODO: Queue follow-up email/SMS job
      console.log(`Queued follow-up ${method} for request ${requestId}`)

      try {
        const isEmail = method.toLowerCase() === 'email'
        const detail = subject
          ? `${message} (subject: "${subject}")`
          : message
        await prisma.quoteNote.create({
          data: {
            quoteId: carrierRequest.quoteId,
            content: isEmail
              ? `Carrier request follow-up email sent (${carrierRequest.requestId}). ${detail}`
              : `Carrier request follow-up (${method.toUpperCase()}) sent (${carrierRequest.requestId}). ${detail}`,
            type: 'COMMUNICATION',
            authorName: 'System',
            activityType: isEmail ? 'email_resent' : 'follow_up_sent',
            isInternal: true
          }
        })
      } catch (noteError) {
        console.error(`Failed to log quote note for follow-up ${requestId}:`, noteError)
      }

    } else {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid action or missing required fields' 
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updatedRequest.id,
        requestId: updatedRequest.requestId,
        status: updatedRequest.status.toLowerCase(),
        followUpCount: updatedRequest.followUpCount,
        lastFollowUpAt: updatedRequest.lastFollowUpAt,
        updatedAt: updatedRequest.updatedAt
      },
      message: action === 'send_follow_up' 
        ? 'Follow-up sent successfully' 
        : 'Request updated successfully'
    })

  } catch (error) {
    console.error('Error updating carrier request:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update carrier request',
        details: error.message 
      },
      { status: 500 }
    )
  }
}