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
    if (!subject || !message || !recipientEmail) {
      return NextResponse.json(
        { error: 'Subject, message, and recipient email are required' },
        { status: 400 }
      )
    }

    // Get carrier details
    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId },
      select: {
        id: true,
        name: true,
        primaryContactEmail: true,
        primaryContactName: true
      }
    })

    if (!carrier) {
      return NextResponse.json(
        { error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // Get quote details if provided
    let quote = null
    if (quoteId) {
      quote = await prisma.quote.findUnique({
        where: { quoteId: quoteId },
        include: {
          customer: true,
          vehicles: true,
          pricing: true
        }
      })
    }

    // Prepare email data for the template
    const emailData = {
      recipientEmail: recipientEmail,
      recipientName: carrier.primaryContactName || carrier.name,
      carrierId: carrier.id,
      carrierName: carrier.name,
      subject: subject,
      message: message,
      quoteId: quote?.quoteId || quoteId || 'N/A',
      carrierQuoteId: carrierQuoteId || 'N/A',
      customerName: quote?.customer ? `${quote.customer.firstName} ${quote.customer.lastName}` : 'Customer',
      vehicles: quote?.vehicles?.map(v => `${v.year} ${v.make} ${v.model}`).join(', ') || 'Vehicle details not available',
      pickupLocation: quote ? `${quote.pickupCity}, ${quote.pickupState}` : 'Pickup location not available',
      deliveryLocation: quote ? `${quote.deliveryCity}, ${quote.deliveryState}` : 'Delivery location not available',
      adminPortalLink: `${process.env.NEXT_PUBLIC_BASE_URL}/admin/quotes/${quoteId}`,
      timestamp: new Date().toISOString()
    }

    // Send email using the queue service
    const emailQueueService = new EmailQueueService()
    const emailResult = await emailQueueService.queueEmail({
      recipientEmail: recipientEmail,
      templateType: 'carrier_follow_up',
      templateData: emailData,
      relatedEntityType: 'carrier',
      relatedEntityId: carrierId,
      priority: 'normal'
    })

    if (emailResult.success && !emailResult.skipped) {
      // Log the follow-up communication
      console.log(`Follow-up email sent to ${carrier.name} (${recipientEmail}) for quote ${quoteId}`)
      
      // TODO: Add communication log to database if needed
      // This could be added to a carrier_communications table or quote_communications table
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
        email: recipientEmail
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