import { NextRequest, NextResponse } from 'next/server'
import { scheduleMissedPickupNotifications } from '@/lib/services/missed-pickup-service'

/**
 * API endpoint for cron job to send missed pickup date notifications
 * This endpoint should be called daily by a cron job or scheduled task
 * 
 * Usage:
 * - Set up a cron job to call this endpoint daily
 * - Example: 0 9 * * * curl -X POST https://yourdomain.com/api/cron/missed-pickup-notifications
 * 
 * Security:
 * - This endpoint should be protected with a secret token
 * - Add authentication headers or API key validation
 */
export async function POST(request: NextRequest) {
  try {
    // Optional: Add authentication/authorization here
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer central-fleet-cron-2024`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Starting missed pickup notifications cron job...')
    
    const result = await scheduleMissedPickupNotifications()
    
    console.log('Missed pickup notifications cron job completed:', result)

    return NextResponse.json({
      success: true,
      message: 'Missed pickup notifications processed successfully',
      result: {
        processed: result.processed,
        emailsSent: result.emailsSent,
        skipped: result.skipped,
        errors: result.errors.length,
        errorDetails: result.errors
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error in missed pickup notifications cron job:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to process missed pickup notifications',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

/**
 * GET endpoint for testing the missed pickup notifications
 * This can be used for manual testing or health checks
 */
export async function GET(request: NextRequest) {
  try {
    console.log('Testing missed pickup notifications...')
    
    const result = await scheduleMissedPickupNotifications()
    
    return NextResponse.json({
      success: true,
      message: 'Missed pickup notifications test completed',
      result: {
        processed: result.processed,
        emailsSent: result.emailsSent,
        skipped: result.skipped,
        errors: result.errors.length,
        errorDetails: result.errors
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error testing missed pickup notifications:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to test missed pickup notifications',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}
