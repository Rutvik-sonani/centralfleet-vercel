import { NextRequest, NextResponse } from 'next/server'
import { getEmailLogById, retryFailedEmail } from '@/lib/admin/email-logs'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    
    if (!id) {
      return NextResponse.json(
        { error: 'Email log ID is required' },
        { status: 400 }
      )
    }
    
    const emailLog = await getEmailLogById(id)
    
    if (!emailLog) {
      return NextResponse.json(
        { error: 'Email log not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      email_log: emailLog
    })
  } catch (error) {
    console.error('Error getting email log:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const data = await request.json()
    const { action } = data
    
    if (!id) {
      return NextResponse.json(
        { error: 'Email log ID is required' },
        { status: 400 }
      )
    }
    
    if (action === 'retry') {
      const success = await retryFailedEmail(id)
      
      if (success) {
        return NextResponse.json({
          success: true,
          message: 'Email marked for retry'
        })
      } else {
        return NextResponse.json(
          { error: 'Failed to retry email' },
          { status: 500 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error processing email log action:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}