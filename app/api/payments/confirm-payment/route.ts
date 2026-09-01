import { NextRequest, NextResponse } from 'next/server'
import stripe from '@/lib/stripe'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createPaymentNotification } from '@/lib/notifications'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'

export async function POST(request: NextRequest) {
  try {
    console.log('=== Payment Confirmation Started ===')
    
    // Get authenticated user
    const { user } = await getAuth()
    console.log('User authentication:', user ? `User ID: ${user.id}` : 'No user found')
    
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { paymentIntentId } = body
    console.log('Payment Intent ID received:', paymentIntentId)

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: 'Payment Intent ID is required' },
        { status: 400 }
      )
    }

    // Retrieve payment intent from Stripe
    console.log('Retrieving payment intent from Stripe...')
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    console.log('Payment intent status:', paymentIntent.status)
    console.log('Payment intent metadata:', paymentIntent.metadata)

    if (paymentIntent.status !== 'succeeded') {
      console.log('Payment not succeeded, current status:', paymentIntent.status)
      return NextResponse.json(
        { error: 'Payment has not succeeded' },
        { status: 400 }
      )
    }

    const invoiceId = paymentIntent.metadata.invoiceId
    console.log('Invoice ID from metadata:', invoiceId)
    
    if (!invoiceId) {
      return NextResponse.json(
        { error: 'Invoice ID not found in payment metadata' },
        { status: 400 }
      )
    }

    // Find the invoice first
    const invoice = await prisma.invoice.findUnique({
      where: { invoiceId: invoiceId },
      include: {
        user: true,
        order: true,
      },
    })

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
      ? invoice.organizationId === orgInfo.organizationId
      : organizationUserIds.includes(invoice.userId)

    if (!hasOrgAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Update invoice status in database
    const updatedInvoice = await prisma.invoice.update({
      where: { invoiceId: invoiceId },
      data: {
        status: 'PAID',
        paidDate: new Date(),
        paymentMethod: 'stripe',
        paymentReference: paymentIntent.id,
      },
      include: {
        user: true,
        order: true,
      },
    })

    // Create payment notification
    try {
      await createPaymentNotification(
        userIdNum,
        updatedInvoice.order?.orderId || '',
        invoiceId,
        'Payment Received',
        `Payment for Invoice ${invoiceId} has been successfully processed via Stripe`,
        true
      )
    } catch (notificationError) {
      console.error('Error creating payment notification:', notificationError)
      // Don't fail the payment confirmation if notification fails
    }

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(updatedInvoice.id, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (payment confirm) failed:', webhookError)
    }

    return NextResponse.json({
      success: true,
      message: 'Payment confirmed and invoice updated',
      invoice: {
        id: updatedInvoice.invoiceId,
        status: updatedInvoice.status.toLowerCase(),
        paidDate: updatedInvoice.paidDate,
        paymentMethod: updatedInvoice.paymentMethod,
        paymentReference: updatedInvoice.paymentReference,
      },
    })
  } catch (error) {
    console.error('Error confirming payment:', error)
    console.error('Error details:', error instanceof Error ? error.message : 'Unknown error')
    if (error instanceof Error && error.stack) {
      console.error('Error stack:', error.stack)
    }
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : 'Unknown error') : undefined
      },
      { status: 500 }
    )
  }
}