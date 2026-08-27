import { NextRequest, NextResponse } from 'next/server'
import stripe, { formatAmountForStripe } from '@/lib/stripe'
import { getAuth } from '@/lib/auth'
import { getInvoiceByInvoiceId } from '@/lib/invoices'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'
import { canAccessRelatedOrganization } from '@/lib/admin/organization-ids'

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { invoiceId } = body

    if (!invoiceId) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      )
    }

    // Get invoice details
    const invoice = await getInvoiceByInvoiceId(invoiceId)
    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Verify the invoice belongs to the authenticated user's active organization
    const userIdNum = parseInt(user.id)
    const orgInfo = await getOrganizationInfo(userIdNum)
    const organizationUserIds = await getOrganizationUserIds(userIdNum)
    const hasOrgAccess = orgInfo
      ? await canAccessRelatedOrganization(orgInfo.organizationId, invoice.organizationId)
      : organizationUserIds.includes(invoice.userId)

    if (!hasOrgAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Check if invoice is already paid
    if (invoice.status === 'paid') {
      return NextResponse.json(
        { error: 'Invoice has already been paid' },
        { status: 400 }
      )
    }

    // Create payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: formatAmountForStripe(invoice.totalAmount),
      currency: 'cad', // Canadian dollars
      metadata: {
        invoiceId: invoice.invoiceId,
        userId: user.id,
        customerEmail: user.email,
      },
      description: `Payment for Invoice ${invoice.invoiceId}`,
      receipt_email: user.email,
    })

    return NextResponse.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: invoice.totalAmount,
      currency: 'CAD',
      invoiceId: invoice.invoiceId,
    })
  } catch (error) {
    console.error('Error creating payment intent:', error)
    console.error('Error details:', error instanceof Error ? error.message : 'Unknown error')
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')
    return NextResponse.json(
      { error: `Internal server error: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}