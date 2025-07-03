import { NextRequest, NextResponse } from 'next/server'
import { addQuoteAttachment } from '@/lib/quotes'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const data = await request.json()
    
    const quoteId = parseInt(id)
    if (isNaN(quoteId)) {
      return NextResponse.json(
        { error: 'Invalid quote ID' },
        { status: 400 }
      )
    }
    
    const { file_name, file_path, file_size, file_type, uploaded_by } = data
    
    if (!file_name || !file_path || !uploaded_by) {
      return NextResponse.json(
        { error: 'file_name, file_path, and uploaded_by are required' },
        { status: 400 }
      )
    }
    
    const attachment = await addQuoteAttachment({
      quote_id: quoteId,
      file_name,
      file_path,
      file_size,
      file_type,
      uploaded_by
    })
    
    if (!attachment) {
      return NextResponse.json(
        { error: 'Failed to add attachment' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      attachment
    })
  } catch (error) {
    console.error('Add attachment error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}