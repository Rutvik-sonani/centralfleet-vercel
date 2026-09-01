import { NextRequest, NextResponse } from 'next/server'
import stripe from '@/lib/stripe'
import { prisma } from '@/lib/prisma'
import { createPaymentNotification } from '@/lib/notifications'

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('stripe-signature')!

    let event
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error('Webhook signature verification failed:', err)
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      )
    }

    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object
        console.log('Payment succeeded:', paymentIntent.id)

        const invoiceId = paymentIntent.metadata?.invoiceId
        if (invoiceId) {
          try {
            // Update invoice status
            const updatedInvoice = await prisma.invoice.update({
              where: { invoice_id: invoiceId },
              data: {
                status: 'PAID',
                paid_date: new Date(),
                payment_method: 'stripe',
                payment_reference: paymentIntent.id,
                updated_at: new Date(),
              },
              include: {
                user: true,
                order: true,
              },
            })

            // Create notification
            if (updatedInvoice.user) {
              await createPaymentNotification(
                updatedInvoice.user.id,
                updatedInvoice.order?.order_id || '',
                invoiceId,
                'Payment Received',
                `Payment for Invoice ${invoiceId} has been successfully processed`,
                true
              )
            }

            console.log('Invoice updated successfully:', invoiceId)

            try {
              const { syncInvoiceBridgeOnInvoiceChange } = await import(
                '@/lib/services/invoice-webhook-service'
              )
              syncInvoiceBridgeOnInvoiceChange(updatedInvoice.id, 'update')
            } catch (webhookError) {
              console.error('Invoice bridge webhook (stripe webhook) failed:', webhookError)
            }
          } catch (dbError) {
            console.error('Error updating invoice:', dbError)
          }
        }
        break

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object
        console.log('Payment failed:', failedPayment.id)

        const failedInvoiceId = failedPayment.metadata?.invoiceId
        if (failedInvoiceId) {
          try {
            // Update invoice with failed payment attempt
            await prisma.invoice.update({
              where: { invoice_id: failedInvoiceId },
              data: {
                updated_at: new Date(),
              },
            })

            console.log('Invoice updated for failed payment:', failedInvoiceId)
          } catch (dbError) {
            console.error('Error updating invoice for failed payment:', dbError)
          }
        }
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    )
  }
}