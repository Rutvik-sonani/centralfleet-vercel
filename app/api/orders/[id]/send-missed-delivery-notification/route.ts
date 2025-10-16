import { NextRequest, NextResponse } from 'next/server'
import { sendMissedDeliveryNotificationForOrder } from '@/lib/services/missed-delivery-service'

/**
 * API endpoint to manually send missed delivery notification to carrier
 * This endpoint is called when admin clicks the "Delivery Date Missed - Take Action" button
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      )
    }

    console.log(`Manual missed delivery notification requested for order: ${id}`)
    
    const result = await sendMissedDeliveryNotificationForOrder(id)
    
    console.log('Manual missed delivery notification result:', result)

    if (result.errors.length > 0) {
      return NextResponse.json({
        success: false,
        message: 'Failed to send missed delivery notification',
        errors: result.errors,
        result: {
          processed: result.processed,
          emailsSent: result.emailsSent,
          skipped: result.skipped,
          errors: result.errors.length
        }
      }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      message: result.emailsSent > 0 
        ? 'Missed delivery notification sent successfully to carrier'
        : 'No notification was sent (order may not meet criteria)',
      result: {
        processed: result.processed,
        emailsSent: result.emailsSent,
        skipped: result.skipped,
        errors: result.errors.length
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error in manual missed delivery notification:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to send missed delivery notification',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}
