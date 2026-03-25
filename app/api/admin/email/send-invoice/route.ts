import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { prisma } from '@/lib/prisma'
import { generateInvoicePDFBuffer } from '@/lib/pdf-react'
/**
 * API endpoint to send invoice email to customer
 * POST /api/email/send-invoice
 * 
 * Body:
 * {
 *   invoiceId: string,
 *   orderId?: string (optional, for validation)
 * }
 */
export async function POST(request: NextRequest) {
  console.log('[SEND INVOICE EMAIL API] Starting invoice email send request')
  
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) {
    console.log('[SEND INVOICE EMAIL API] Authentication failed')
    return authError
  }
  
  try {
    const body = await request.json()
    const { invoiceId, emailData } = body
    
    // Validate required fields
    if (!invoiceId) {
      console.log('[SEND INVOICE EMAIL API] Missing required field: invoiceId')
      return NextResponse.json(
        { 
          error: 'Missing required field: invoiceId',
          details: 'invoiceId is required to send invoice email'
        },
        { status: 400 }
      )
    }

    if (!emailData || (!emailData.to || emailData.to.length === 0) || !emailData.subject) {
      console.log('[SEND INVOICE EMAIL API] Missing required email data')
      return NextResponse.json(
        {
          error: 'Missing required email data',
          details: 'emailData with to (at least one email) and subject is required'
        },
        { status: 400 }
      )
    }

    if (!emailData.templateData) {
      console.log('[SEND INVOICE EMAIL API] Missing templateData')
      return NextResponse.json(
        { 
          error: 'Missing template data',
          details: 'templateData is required for template processing'
        },
        { status: 400 }
      )
    }
    
    console.log(`[SEND INVOICE EMAIL API] Processing invoice email for invoiceId: ${invoiceId}`)
    
    // Fetch invoice with all related data for PDF generation
    const invoice = await prisma.invoice.findUnique({
      where: { 
        invoiceId: invoiceId 
      },
      include: {
        order: {
          include: {
            user: true,
            vehicle: true,
            quote: true
          }
        }
      }
    })
    
    if (!invoice) {
      console.log(`[SEND INVOICE EMAIL API] Invoice not found: ${invoiceId}`)
      return NextResponse.json(
        { 
          error: 'Invoice not found',
          details: `No invoice found with ID: ${invoiceId}`
        },
        { status: 404 }
      )
    }
    
    // Validate invoice status
    if (invoice.status === 'CANCELLED') {
      console.log(`[SEND INVOICE EMAIL API] Cannot send email for cancelled invoice: ${invoiceId}`)
      return NextResponse.json(
        { 
          error: 'Cannot send email for cancelled invoice',
          details: 'Invoice is cancelled and cannot be sent to customer'
        },
        { status: 400 }
      )
    }
    
    console.log(`[SEND INVOICE EMAIL API] Received payload:`, {
      invoiceId,
      emailData: {
      to: emailData.to,
      cc: emailData.cc,
      subject: emailData.subject,
        templateData: emailData.templateData
      }
    })

    // Parse To emails (handle array or backward compatibility with string)
    let toEmails: string[] = []
    if (emailData.to) {
      if (Array.isArray(emailData.to)) {
        toEmails = emailData.to.filter((email: any) => email && email.trim())
      } else if (typeof emailData.to === 'string') {
        toEmails = [emailData.to.trim()].filter((email: any) => email)
      }
    }

    // Parse CC emails (handle comma-separated or array)
    let ccEmails: string[] = []
    if (emailData.cc) {
      if (Array.isArray(emailData.cc)) {
        ccEmails = emailData.cc.filter((email: any) => email && email.trim())
      } else if (typeof emailData.cc === 'string') {
        ccEmails = emailData.cc.split(',').map((email: any) => email.trim()).filter((email: any) => email)
      }
    }

    console.log(`[SEND INVOICE EMAIL API] To emails parsed:`, toEmails)
    console.log(`[SEND INVOICE EMAIL API] CC emails parsed:`, ccEmails)
    console.log(`[SEND INVOICE EMAIL API] About to queue email with:`, {
      recipientEmails: toEmails,
      ccEmail: ccEmails.length > 0 ? ccEmails : undefined,
      customSubject: emailData.subject,
      ccEmailsLength: ccEmails.length
    })

    // Generate PDF attachment
    let pdfBuffer: Buffer | null = null
    try {
      console.log(`[SEND INVOICE EMAIL API] Generating PDF for invoice: ${invoiceId}`)
      
      // Prepare data for PDF generation
      const pdfData = {
        id: invoice.invoiceId,
        number: invoice.invoiceId,
        status: invoice.status || 'PENDING',
        statusLabel: invoice.status || 'Pending',
        issueDate: invoice.createdAt.toLocaleDateString(),
        dueDate: invoice.dueDate ? invoice.dueDate.toLocaleDateString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
        subtotal: Number(invoice.subtotal) || 0,
        tax: Number(invoice.tax) || 0,
        taxRate: Number(invoice.taxRate) || 0,
        amount: Number(invoice.totalAmount),
        customer: {
          name: invoice.order?.user?.firstName && invoice.order?.user?.lastName 
            ? `${invoice.order.user.firstName} ${invoice.order.user.lastName}` 
            : invoice.order?.user?.email || 'Customer',
          company: invoice.order?.user?.company || '',
          phone: invoice.order?.user?.phone || '',
          email: invoice.order?.user?.email || '',
          billingAddress: {
            street: invoice.order?.user?.address || '',
            city: '',
            province: '',
            postalCode: ''
          }
        },
        company: {
          name: 'Central Fleet',
          address: {
            street: '123 Business St',
            city: 'Toronto',
            province: 'ON',
            postalCode: 'M5V 3A8'
          },
          phone: '(514) 556-3597',
          email: 'billing@centralfleet.com',
          taxId: '123456789'
        },
        lineItems: [{
          description: 'Vehicle Transport Service',
          details: `${invoice.order?.vehicle?.year || ''} ${invoice.order?.vehicle?.make || ''} ${invoice.order?.vehicle?.model || ''}`,
          quantity: 1,
          unitPrice: Number(invoice.subtotal) || 0,
          total: Number(invoice.subtotal) || 0
        }],
        pickupLocation: invoice.order?.quote ? {
          address: invoice.order.quote.pickupAddress || '',
          city: invoice.order.quote.pickupCity || '',
          state: invoice.order.quote.pickupState || '',
          zip: invoice.order.quote.pickupZip || ''
        } : undefined,
        deliveryLocation: invoice.order?.quote ? {
          address: invoice.order.quote.deliveryAddress || '',
          city: invoice.order.quote.deliveryCity || '',
          state: invoice.order.quote.deliveryState || '',
          zip: invoice.order.quote.deliveryZip || ''
        } : undefined,
        vehicles: invoice.order?.vehicle ? [{
          id: invoice.order.vehicle.id,
          year: invoice.order.vehicle.year?.toString() || '',
          make: invoice.order.vehicle.make || '',
          model: invoice.order.vehicle.model || '',
          vin: invoice.order.vehicle.vin || ''
        }] : null,
        order: {
          id: invoice.order?.orderId || '',
          status: invoice.order?.status || '',
          vehicle: `${invoice.order?.vehicle?.year || ''} ${invoice.order?.vehicle?.make || ''} ${invoice.order?.vehicle?.model || ''}`,
          route: `${invoice.order?.quote?.pickupAddress || ''} to ${invoice.order?.quote?.deliveryAddress || ''}`,
          vehicleId: invoice.order?.vehicle?.id
        },
        gstRate: invoice.gstRate ? Number(invoice.gstRate) : 0,
        gstAmount: invoice.gstAmount ? Number(invoice.gstAmount) : 0,
        qstRate: invoice.qstRate ? Number(invoice.qstRate) : 0,
        qstAmount: invoice.qstAmount ? Number(invoice.qstAmount) : 0,
        hstRate: invoice.hstRate ? Number(invoice.hstRate) : 0,
        hstAmount: invoice.hstAmount ? Number(invoice.hstAmount) : 0,
        pstRate: invoice.pstRate ? Number(invoice.pstRate) : 0,
        pstAmount: invoice.pstAmount ? Number(invoice.pstAmount) : 0
      }


      pdfBuffer = await generateInvoicePDFBuffer(pdfData)
      console.log(`[SEND INVOICE EMAIL API] PDF generated successfully, size: ${pdfBuffer.length} bytes`)
    } catch (pdfError) {
      console.error(`[SEND INVOICE EMAIL API] Failed to generate PDF:`, pdfError)
      // Continue without PDF attachment if generation fails
    }

    // Queue the email with template data for template #8 processing
    const emailResult = await emailQueueService.queueEmail({
      recipientEmail: toEmails, // Pass array of recipient emails
      ccEmail: ccEmails.length > 0 ? ccEmails : undefined,
      templateType: 'invoice_sent',
      relatedEntityType: 'invoice',
      relatedEntityId: invoice.invoiceId,
      customSubject: emailData.subject,
      templateData: {
        customerName: emailData.templateData?.customerName,
        orderId: emailData.templateData?.orderId,
        vehicleDetails: emailData.templateData?.vehicleDetails,
        pickupAddress: emailData.templateData?.pickupAddress,
        deliveryAddress: emailData.templateData?.deliveryAddress,
        amount: emailData.templateData?.amount,
        invoiceLink: emailData.templateData?.invoiceLink,
        invoiceId: invoice.invoiceId,
        totalAmount: invoice.totalAmount,
        pdfBuffer: pdfBuffer // Pass PDF buffer for attachment
      }
    })
    
    if (emailResult.success) {
      if (emailResult.skipped) {
        console.log(`[SEND INVOICE EMAIL API] Email skipped: ${emailResult.reason}`)
        return NextResponse.json({
          success: true,
          skipped: true,
          message: 'Invoice email was skipped',
          reason: emailResult.reason,
          invoiceId: invoice.invoiceId,
          recipientEmails: toEmails
        })
      } else {
        try {
          await prisma.invoiceNote.create({
            data: {
              invoiceId: invoice.id,
              content: `Invoice email sent to ${toEmails.join(', ')}${ccEmails.length ? ` (cc: ${ccEmails.join(', ')})` : ''} - Subject: "${emailData.subject}"`,
              type: 'COMMUNICATION',
              authorName: 'System',
              activityType: 'email_sent',
              isInternal: true,
            }
          })
        } catch (noteError) {
          console.error('[SEND INVOICE EMAIL API] Failed to log invoice note:', noteError)
        }
        console.log(`[SEND INVOICE EMAIL API] Email sent successfully: ${emailResult.messageId}`)
        return NextResponse.json({
          success: true,
          message: 'Invoice email sent successfully',
          messageId: emailResult.messageId,
          invoiceId: invoice.invoiceId,
          recipientEmails: toEmails
        })
      }
    } else {
      console.error(`[SEND INVOICE EMAIL API] Failed to send email: ${emailResult.error}`)
      return NextResponse.json(
        { 
          error: 'Failed to send invoice email',
          details: emailResult.error,
          invoiceId: invoice.invoiceId,
          recipientEmails: toEmails
        },
        { status: 500 }
      )
    }
    
  } catch (error: any) {
    console.error('[SEND INVOICE EMAIL API] Error processing request:', error)
    
    // Handle JSON parsing errors
    if (error instanceof SyntaxError && error.message.includes('JSON')) {
      return NextResponse.json(
        { 
          error: 'Invalid JSON in request body',
          details: 'Request body must be valid JSON'
        },
        { status: 400 }
      )
    }
    
    // Handle database errors
    if (error.code === 'P2002') {
      return NextResponse.json(
        { 
          error: 'Database constraint violation',
          details: 'A record with this data already exists'
        },
        { status: 409 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : 'An unexpected error occurred'
      },
      { status: 500 }
    )
  }
}

/**
 * GET endpoint to check invoice email status
 * GET /api/email/send-invoice?invoiceId=INV-2024-001
 */
export async function GET(request: NextRequest) {
  console.log('[SEND INVOICE EMAIL API] Checking invoice email status')
  
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) {
    console.log('[SEND INVOICE EMAIL API] Authentication failed')
    return authError
  }
  
  try {
    const { searchParams } = new URL(request.url)
    const invoiceId = searchParams.get('invoiceId')
    
    if (!invoiceId) {
      console.log('[SEND INVOICE EMAIL API] Missing invoiceId parameter')
      return NextResponse.json(
        { 
          error: 'Missing required parameter: invoiceId',
          details: 'invoiceId query parameter is required'
        },
        { status: 400 }
      )
    }
    
    console.log(`[SEND INVOICE EMAIL API] Checking email status for invoice: ${invoiceId}`)
    
    // Check if invoice exists
    const invoice = await prisma.invoice.findUnique({
      where: { invoiceId },
      include: {
        order: {
          include: {
            user: true
          }
        }
      }
    })
    
    if (!invoice) {
      console.log(`[SEND INVOICE EMAIL API] Invoice not found: ${invoiceId}`)
      return NextResponse.json(
        { 
          error: 'Invoice not found',
          details: `No invoice found with ID: ${invoiceId}`
        },
        { status: 404 }
      )
    }
    
    // Check email logs for this invoice
    const emailLogs = await prisma.emailLog.findMany({
      where: {
        templateType: 'invoice_sent',
        relatedEntityType: 'invoice',
        relatedEntityId: invoiceId
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    
    console.log(`[SEND INVOICE EMAIL API] Found ${emailLogs.length} email logs for invoice: ${invoiceId}`)
    
    return NextResponse.json({
      invoiceId,
      orderId: invoice.order?.orderId || invoice.orderId.toString(),
      customerEmail: invoice.order?.user?.email,
      emailLogs: emailLogs.map(log => ({
        id: log.id,
        status: log.status,
        createdAt: log.createdAt,
        sentAt: log.sentAt,
        messageId: log.messageId,
        errorMessage: log.errorMessage,
        attempts: log.attempts
      })),
      hasEmailLogs: emailLogs.length > 0,
      latestEmailStatus: emailLogs.length > 0 ? emailLogs[0].status : null
    })
    
  } catch (error: any) {
    console.error('[SEND INVOICE EMAIL API] Error checking email status:', error)
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : 'An unexpected error occurred'
      },
      { status: 500 }
    )
  }
}
