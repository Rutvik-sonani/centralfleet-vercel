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
    const { subject, message, recipientEmail, quoteId, carrierQuoteId } = await request.json()
    const { id: carrierId } = await params

    // Validate required fields
    if (!subject || !message) {
      return NextResponse.json(
        { 
          error: 'Subject and message are required',
          received: { subject: !!subject, message: !!message, recipientEmail: !!recipientEmail }
        },
        { status: 400 }
      )
    }

    // Get carrier details
    const carrier = await prisma.carrier.findFirst({
      where: { id: carrierId, deletedAt: null },
      select: {
        id: true,
        name: true,
        contactEmail: true,
        contactName: true
      }
    })

    if (!carrier) {
      return NextResponse.json(
        { error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // Use provided email or fall back to carrier's contact email
    const finalRecipientEmail = recipientEmail || carrier.contactEmail
    
    if (!finalRecipientEmail) {
      return NextResponse.json(
        { error: 'No email address found for this carrier' },
        { status: 400 }
      )
    }

    // Get quote details if provided
    let quote = null
    if (quoteId) {
      quote = await prisma.quote.findUnique({
        where: { quoteId: quoteId },
        include: {
          user: true,
          vehicles: true
        }
      })
    }

    // Generate carrier-specific quote link
    const carrierQuoteLink = `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-quote/${quote?.quoteId || quoteId}/${carrier.id}`

    // Prepare email data for the template - matching sendCarrierFollowUpEmail parameters
    const emailData = {
      carrierEmail: finalRecipientEmail,
      carrierName: carrier.name,
      quoteId: quote?.quoteId || quoteId || 'N/A',
      subject: subject,
      message: message,
      vehicleDetails: quote?.vehicles?.map(v => `${v.year} ${v.make} ${v.model}`).join(', ') || 'Vehicle details not available',
      pickupLocation: quote ? `${quote.pickupCity}, ${quote.pickupState}` : 'Pickup location not available',
      deliveryLocation: quote ? `${quote.deliveryCity}, ${quote.deliveryState}` : 'Delivery location not available',
      carrierQuoteLink: carrierQuoteLink
    }

    // Send email using the queue service
    const emailQueueService = new EmailQueueService()
    const emailResult = await emailQueueService.queueEmail({
      recipientEmail: finalRecipientEmail,
      templateType: 'carrier_follow_up',
      templateData: emailData,
      relatedEntityType: 'carrier',
      relatedEntityId: carrierId,
      priority: 'normal'
    })

    if (emailResult.success && !emailResult.skipped) {
      // Log the follow-up communication
      console.log(`Follow-up email sent to ${carrier.name} (${recipientEmail}) for quote ${quoteId}`)
      
      // Create system note
      await prisma.carrierNote.create({
        data: {
          carrierId,
          content: `Follow-up email sent to ${finalRecipientEmail} (Subject: ${subject})`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'profile_update', // Or create a new activity type if appropriate
          isInternal: true
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: emailResult.skipped 
        ? 'Follow-up email was already sent recently to this carrier' 
        : 'Follow-up email sent successfully',
      messageId: emailResult.messageId,
      skipped: emailResult.skipped,
      carrier: {
        id: carrier.id,
        name: carrier.name,
        email: finalRecipientEmail
      }
    })

  } catch (error) {
    console.error('Failed to send carrier follow-up email:', error)
    return NextResponse.json(
      { 
        error: 'Failed to send follow-up email',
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
  const { id: carrierId } = await params
  
  return NextResponse.json({
    success: true,
    message: 'Carrier follow-up email endpoint is active',
    carrierId: carrierId,
    timestamp: new Date().toISOString()
  })
}