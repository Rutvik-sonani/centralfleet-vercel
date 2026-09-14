import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'
import { emailQueueService } from '@/lib/services/email-queue-service'

// GET /api/admin/carrier-requests - List all carrier quote requests with filters
export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { searchParams } = new URL(request.url)
    
    // Filter parameters
    const quoteId = searchParams.get('quote_id')
    const carrierId = searchParams.get('carrier_id')
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const sortBy = searchParams.get('sort_by') || 'sentAt'
    const sortOrder = searchParams.get('sort_order') || 'desc'

    // Validate sort field to prevent Prisma errors
    const validSortFields = ['sentAt', 'createdAt', 'updatedAt', 'status', 'priority', 'requestId']
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'sentAt'

    // Build where clause
    const whereClause: any = {}
    
    // Handle quote_id - it might be a string ID (QTE-20250721-0001) or integer ID
    if (quoteId) {
      // If it's a string format like QTE-20250721-0001, look up the quote first
      if (isNaN(parseInt(quoteId))) {
        const quote = await prisma.quote.findUnique({
          where: { quoteId: quoteId },
          select: { id: true }
        })
        if (quote) {
          whereClause.quoteId = quote.id
        } else {
          // Quote not found, return empty result
          return NextResponse.json({
            success: true,
            data: {
              requests: [],
              pagination: {
                page,
                limit,
                total: 0,
                totalPages: 0
              }
            }
          })
        }
      } else {
        whereClause.quoteId = parseInt(quoteId)
      }
    }
    if (carrierId) whereClause.carrierId = carrierId
    if (status) whereClause.status = status.toUpperCase()
    if (priority) whereClause.priority = priority.toUpperCase()

    // Get total count
    const totalCount = await prisma.carrierQuoteRequest.count({
      where: whereClause
    })

    // Get requests with relations
    const requests = await prisma.carrierQuoteRequest.findMany({
      where: whereClause,
      include: {
        quote: {
          include: {
            user: true,
            vehicles: true
          }
        },
        carrier: {
          include: {
            contacts: {
              where: { isPrimary: true },
              take: 1
            }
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
        carrierQuotes: {
          select: {
            id: true,
            status: true,
            carrierAmount: true,
            customerAmount: true,
            receivedAt: true
          }
        },
        followUps: {
          select: {
            id: true,
            type: true,
            sentAt: true,
            responseReceived: true
          },
          orderBy: {
            sentAt: 'desc'
          },
          take: 3
        }
      },
      orderBy: {
        [finalSortBy]: sortOrder
      },
      skip: (page - 1) * limit,
      take: limit
    })

    // Transform data for frontend
    const transformedRequests = requests.map(request => ({
      id: request.id,
      requestId: request.requestId,
      status: request.status.toLowerCase(),
      priority: request.priority.toLowerCase(),
      // Used to identify whether this carrier request was created as an availability check.
      // The POST handler already re-sends the availability email when this marker is present.
      internalNotes: request.internalNotes || null,
      isAvailabilityRequest:
        typeof request.internalNotes === 'string' &&
        request.internalNotes.includes('[REQUEST_TYPE:AVAILABILITY_CHECK]'),
      
      // Quote info
      quote: {
        id: request.quote.id,
        quoteId: request.quote.quoteId,
        customer: {
          name: `${request.quote.user.firstName} ${request.quote.user.lastName}`,
          company: request.quote.user.company
        },
        route: {
          from: `${request.quote.pickupCity}, ${request.quote.pickupState}`,
          to: `${request.quote.deliveryCity}, ${request.quote.deliveryState}`
        },
        vehicles: request.quote.vehicles.length
      },
      
      // Carrier info
      carrier: {
        id: request.carrier.id,
        name: request.carrier.name,
        rating: request.carrier.rating,
        contact: request.carrier.contacts[0] || null
      },
      
      // Request details
      requestedAmount: request.requestedAmount,
      maxAcceptableAmount: request.maxAcceptableAmount,
      requestDeadline: request.requestDeadline,
      
      // Timeline
      sentAt: request.sentAt,
      responseReceivedAt: request.responseReceivedAt,
      followUpCount: request.followUpCount,
      lastFollowUpAt: request.lastFollowUpAt,
      
      // Email status
      emailStatus: request.emailStatus?.toLowerCase() || null,
      emailDelivered: request.emailDelivered,
      emailOpened: request.emailOpened,
      
      // Admin info
      sentBy: request.sentByAdmin,
      
      // Responses
      hasResponse: request.carrierQuotes.length > 0,
      quotes: request.carrierQuotes,
      recentFollowUps: request.followUps
    }))

    return NextResponse.json({
      success: true,
      data: {
        requests: transformedRequests,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      }
    })

  } catch (error) {
    console.error('Error fetching carrier requests:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch carrier requests',
        details: error.message,
        method: 'GET'
      },
      { status: 500 }
    )
  }
}

// POST /api/admin/carrier-requests - Send quote requests to selected carriers
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    console.log('POST request received - Method:', request.method, 'URL:', request.url)
    
    let body = {}
    
    // Try to parse JSON body, handle empty or invalid JSON
    try {
      body = await request.json()
    } catch (jsonError) {
      console.log('Failed to parse JSON body:', jsonError.message)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid JSON in request body',
          details: jsonError.message
        },
        { status: 400 }
      )
    }

    const {
      quoteId,
      carrierIds,
      requestedAmount,
      maxAcceptableAmount,
      requestDeadline,
      pickupFlexibility,
      deliveryFlexibility,
      requestMessage,
      internalNotes,
      priority = 'NORMAL',
      sendByEmail = true,
      sentByAdminId
    } = body

    // Debug: Log the request body
    console.log('POST request body:', JSON.stringify(body, null, 2))

    // Validate required fields with detailed error messages
    if (!quoteId) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Quote ID is required',
          received: { quoteId, hasCarrierIds: !!carrierIds }
        },
        { status: 400 }
      )
    }

    if (!carrierIds || !Array.isArray(carrierIds) || carrierIds.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Carrier IDs array is required',
          received: { quoteId, carrierIds, isArray: Array.isArray(carrierIds) }
        },
        { status: 400 }
      )
    }

    const { MAX_CARRIER_REQUESTS_PER_SEND } = await import('@/lib/constants/carrier-request')
    if (carrierIds.length > MAX_CARRIER_REQUESTS_PER_SEND) {
      return NextResponse.json(
        {
          success: false,
          error: `You can send quote request emails to at most ${MAX_CARRIER_REQUESTS_PER_SEND} carriers at a time. You selected ${carrierIds.length}. Please select ${MAX_CARRIER_REQUESTS_PER_SEND} or fewer and try again.`,
          maxAllowed: MAX_CARRIER_REQUESTS_PER_SEND,
          selected: carrierIds.length,
        },
        { status: 400 }
      )
    }

    // Use provided admin ID or default fallback (1) for development
    const adminId = sentByAdminId || 1

    // Get quote details
    const quote = await prisma.quote.findUnique({
      where: { quoteId: (quoteId) },
      include: {
        user: true,
        vehicles: true
      }
    })

    if (!quote) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Quote not found' 
        },
        { status: 404 }
      )
    }

    // Get carriers
    const carriers = await prisma.carrier.findMany({
      where: {
        id: { in: carrierIds },
        status: 'ACTIVE'
      },
      include: {
        contacts: {
          where: { isPrimary: true },
          take: 1
        }
      }
    })

    if (carriers.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'No active carriers found' 
        },
        { status: 404 }
      )
    }

    // Create request records
    const requests = []
    let resentAvailabilityEmails = 0
    const emailJobs = []

    for (const carrier of carriers) {
      // Check if request already exists
      const existingRequest = await prisma.carrierQuoteRequest.findUnique({
        where: {
          unique_quote_carrier_request: {
            quoteId: quote.id,
            carrierId: carrier.id,
          },
        },
      });

      if (existingRequest) {
        console.log(`Request already exists for carrier ${carrier.id}`)

        const isAvailabilityRequest =
          typeof internalNotes === 'string' &&
          internalNotes.includes('[REQUEST_TYPE:AVAILABILITY_CHECK]')

        // Availability checks must still send an email even when request row already exists.
        const carrierRecipientEmail = carrier.contacts[0]?.email || carrier.contactEmail || null
        if (isAvailabilityRequest && sendByEmail && carrierRecipientEmail) {
          console.log(`Availability re-send path triggered for existing request ${existingRequest.id}`)
          try {
            await prisma.carrierQuoteRequest.update({
              where: { id: existingRequest.id },
              data: {
                requestMessage,
                internalNotes,
                updatedAt: new Date(),
              },
            })

            const emailResult = await emailQueueService.queueEmail({
              recipientEmail: carrierRecipientEmail,
              templateType: 'carrier_availability_request',
              relatedEntityType: 'carrier_request',
              relatedEntityId: existingRequest.id,
              templateData: {
                carrierEmail: carrierRecipientEmail,
                carrierName: carrier.name || 'Carrier',
                quoteId: quote.quoteId,
              requestedAmount: requestedAmount != null ? String(requestedAmount) : null,
                pickupCity: quote.pickupCity,
                pickupState: quote.pickupState,
                deliveryCity: quote.deliveryCity,
                deliveryState: quote.deliveryState,
                pickupAddress: quote.pickupAddress,
                deliveryAddress: quote.deliveryAddress,
                vehicleDetails: quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', '),
                pickupLocation: `${quote.pickupAddress}, ${quote.pickupCity}, ${quote.pickupState}`,
                deliveryLocation: `${quote.deliveryAddress}, ${quote.deliveryCity}, ${quote.deliveryState}`,
                carrierQuoteLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-quote/${quote.quoteId}/${carrier.id}`,
                requestMessage: requestMessage || '',
              }
            })

            if (emailResult.success && !emailResult.skipped) {
              resentAvailabilityEmails += 1
              console.log(`Availability email queued for existing request ${existingRequest.id}`)
              try {
                await prisma.quoteNote.create({
                  data: {
                    quoteId: quote.id,
                    content: `Availability request re-sent to carrier ${carrier.name} (${carrierRecipientEmail}).`,
                    type: 'COMMUNICATION',
                    authorName: 'System',
                    activityType: 'email_resent',
                    isInternal: true
                  }
                })
              } catch (noteError) {
                console.error(`Failed to log quote note for availability re-send ${existingRequest.id}:`, noteError)
              }
            } else {
              console.warn(`Availability email not sent for existing request ${existingRequest.id}:`, emailResult.reason || emailResult.error)
            }
          } catch (availabilityEmailError) {
            console.error(`Failed to send availability email for existing request ${existingRequest.id}:`, availabilityEmailError)
          }
        } else if (isAvailabilityRequest && sendByEmail && !carrierRecipientEmail) {
          console.warn(`Availability request skipped: no carrier email found for carrier ${carrier.id}`)
        }
        continue
      }

      // Generate unique request ID
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const requestCount = await prisma.carrierQuoteRequest.count({
        where: {
          requestId: {
            startsWith: `CQR-${today}-`
          }
        }
      })

      const requestId = `CQR-${today}-${(requestCount + 1).toString().padStart(4, '0')}`
      
      // Create request record
      const carrierRequest = await prisma.carrierQuoteRequest.create({
        data: {
          requestId,
          quoteId: quote.id,
          carrierId: carrier.id,
          status: 'SENT',
          priority: priority.toUpperCase(),
          requestedAmount: requestedAmount ? parseFloat(requestedAmount) : null,
          maxAcceptableAmount: maxAcceptableAmount ? parseFloat(maxAcceptableAmount) : null,
          requestDeadline: requestDeadline ? new Date(requestDeadline) : null,
          pickupFlexibility: pickupFlexibility ? parseInt(pickupFlexibility) : null,
          deliveryFlexibility: deliveryFlexibility ? parseInt(deliveryFlexibility) : null,
          requestMessage,
          internalNotes,
          contactPersonId: carrier.contacts[0]?.id || null,
          sentByAdminId: parseInt(adminId),
          emailStatus: sendByEmail ? 'PENDING' : null,
          emailSentAt: sendByEmail ? new Date() : null
        }
      })

      requests.push(carrierRequest)
      try {
        const carrierRecipientEmail = carrier.contacts[0]?.email || carrier.contactEmail || 'no-email'
        const noteContent = sendByEmail
          ? `Quote request sent to carrier ${carrier.name} (${carrierRecipientEmail}).`
          : `Quote request created for carrier ${carrier.name} (email sending disabled).`
        await prisma.quoteNote.create({
          data: {
            quoteId: quote.id,
            content: noteContent,
            type: 'COMMUNICATION',
            authorName: 'System',
            activityType: 'carrier_request_sent',
            isInternal: true
          }
        })
      } catch (noteError) {
        console.error(`Failed to log quote note for request ${carrierRequest.id}:`, noteError)
      }

      // Queue email job if needed
      if (sendByEmail && carrier.contacts[0]) {
        emailJobs.push({
          requestId: carrierRequest.id,
          carrierEmail: carrier.contacts[0].email,
          carrierName: carrier.name,
          contactName: carrier.contacts[0].name,
          quoteDetails: quote,
          requestMessage,
          requestDeadline
        })
      }
    }

    // Update quote status to 'SOURCING_RATES' if this is the first time carriers are contacted
    if (requests.length > 0 && quote.status === 'REQUESTED') {
      await prisma.quote.update({
        where: { id: quote.id },
        data: { 
          status: 'SOURCING_RATES',
          updatedAt: new Date()
        }
      })
      console.log(`Updated quote ${quote.quoteId} status from 'REQUESTED' to 'SOURCING_RATES'`)
    }

    // TODO: Queue email sending jobs
    // This would integrate with your email service (SendGrid, AWS SES, etc.)
    console.log(`Queued ${emailJobs.length} email jobs for processing`)

    return NextResponse.json({
      success: true,
      data: {
        requestsSent: requests.length,
        emailsQueued: emailJobs.length,
        resentAvailabilityEmails,
        requests: requests.map(req => ({
          id: req.id,
          requestId: req.requestId,
          carrierId: req.carrierId,
          status: req.status.toLowerCase(),
          sentAt: req.sentAt
        }))
      },
      message: `Successfully sent ${requests.length} quote requests to carriers${resentAvailabilityEmails > 0 ? ` and re-sent ${resentAvailabilityEmails} availability email(s)` : ''}`
    })

  } catch (error) {
    console.error('Error creating carrier requests:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create carrier requests',
        details: error.message,
        method: 'POST'
      },
      { status: 500 }
    )
  }
}