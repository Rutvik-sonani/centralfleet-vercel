import { NextRequest, NextResponse } from 'next/server'
import { EmailQueueService } from '@/lib/services/email-queue-service'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { subject, message, carrierIds } = await request.json()
    const { id: quoteId } = await params

    // Validate required fields
    if (!subject || !message || !carrierIds || !Array.isArray(carrierIds) || carrierIds.length === 0) {
      return NextResponse.json(
        { error: 'Subject, message, and carrierIds array are required' },
        { status: 400 }
      )
    }

    // Get quote details
    const quote = await prisma.quote.findFirst({
      where: {
        quoteId: quoteId,
        deletedAt: null
      },
      include: {
        user: true,
        vehicles: true
      }
    })

    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Get carrier details for all requested carriers
    const carriers = await prisma.carrier.findMany({
      where: { 
        id: { in: carrierIds }
      },
      select: {
        id: true,
        name: true,
        contactEmail: true,
        contactName: true
      }
    })

    if (carriers.length === 0) {
      return NextResponse.json(
        { error: 'No valid carriers found' },
        { status: 404 }
      )
    }

    // Prepare common email data
    const vehicleDetails = quote.vehicles?.map(v => `${v.year} ${v.make} ${v.model}`).join(', ') || 'Vehicle details not available'
    const pickupLocation = `${quote.pickupCity}, ${quote.pickupState}`
    const deliveryLocation = `${quote.deliveryCity}, ${quote.deliveryState}`

    // Send emails to all carriers
    const emailQueueService = new EmailQueueService()
    const results = []

    for (const carrier of carriers) {
      const recipientEmail = carrier.contactEmail
      if (!recipientEmail) {
        results.push({
          carrierId: carrier.id,
          carrierName: carrier.name,
          success: false,
          error: 'No email address found for carrier',
          skipped: false
        })
        continue
      }

      // Generate carrier-specific quote link
      const carrierQuoteLink = `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-quote/${quote.quoteId}/${carrier.id}`

      // Prepare email data for the template - matching sendCarrierFollowUpEmail parameters
      const emailData = {
        carrierEmail: recipientEmail,
        carrierName: carrier.name,
        quoteId: quote.quoteId,
        subject: subject,
        message: message,
        vehicleDetails: vehicleDetails,
        pickupLocation: pickupLocation,
        deliveryLocation: deliveryLocation,
        carrierQuoteLink: carrierQuoteLink
      }

      try {
        // Send email using the queue service
        const emailResult = await emailQueueService.queueEmail({
          recipientEmail: recipientEmail,
          templateType: 'carrier_follow_up',
          templateData: emailData,
          relatedEntityType: 'quote',
          relatedEntityId: quoteId,
          priority: 'normal'
        })

        results.push({
          carrierId: carrier.id,
          carrierName: carrier.name,
          email: recipientEmail,
          success: emailResult.success,
          messageId: emailResult.messageId,
          skipped: emailResult.skipped || false,
          error: emailResult.error
        })

        if (emailResult.success && !emailResult.skipped) {
          console.log(`Follow-up email sent to ${carrier.name} (${recipientEmail}) for quote ${quoteId}`)
          try {
            await prisma.quoteNote.create({
              data: {
                quoteId: quote.id,
                content: `Carrier follow-up email sent to ${carrier.name} (${recipientEmail}) - Subject: "${subject}"`,
                type: 'COMMUNICATION',
                authorName: 'System',
                activityType: 'email_sent',
                isInternal: true,
              }
            })
          } catch (noteError) {
            console.error(`Failed to log quote note for follow-up email (${carrier.name}):`, noteError)
          }
        }
      } catch (error) {
        console.error(`Failed to send follow-up email to ${carrier.name}:`, error)
        results.push({
          carrierId: carrier.id,
          carrierName: carrier.name,
          email: recipientEmail,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          skipped: false
        })
      }
    }

    // Calculate summary
    const successful = results.filter(r => r.success && !r.skipped).length
    const skipped = results.filter(r => r.skipped).length
    const failed = results.filter(r => !r.success).length

    return NextResponse.json({
      success: true,
      message: `Follow-up emails processed: ${successful} sent, ${skipped} skipped, ${failed} failed`,
      summary: {
        total: results.length,
        sent: successful,
        skipped: skipped,
        failed: failed
      },
      results: results,
      quote: {
        id: quote.quoteId,
        vehicles: vehicleDetails,
        route: `${pickupLocation} → ${deliveryLocation}`
      }
    })

  } catch (error) {
    console.error('Failed to send batch follow-up emails:', error)
    return NextResponse.json(
      { 
        error: 'Failed to send follow-up emails',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// GET method for health check
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: quoteId } = await params
  
  return NextResponse.json({
    success: true,
    message: 'Batch follow-up email endpoint is active',
    quoteId: quoteId,
    endpoint: `/api/admin/quotes/${quoteId}/send-follow-up`,
    timestamp: new Date().toISOString()
  })
}