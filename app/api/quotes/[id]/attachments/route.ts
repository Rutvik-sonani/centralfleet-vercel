import { NextRequest, NextResponse } from 'next/server'
import { addQuoteAttachment, getQuoteById, getQuoteByQuoteId } from '@/lib/quotes'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { getAuth } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // First, get the numeric quote ID regardless of input format
    let numericQuoteId: number
    if (isNaN(parseInt(id))) {
      // Handle string quote ID like "QTE-20250819-0003"
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericQuoteId = quote.id
    } else {
      // Handle numeric ID
      numericQuoteId = parseInt(id)
    }

    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if this is a file upload or JSON data
    const contentType = request.headers.get('content-type')
    
    if (contentType?.includes('multipart/form-data')) {
      // Handle file upload
      const formData = await request.formData()
      const file = formData.get('file') as File
      const description = formData.get('description') as string

      if (!file) {
        return NextResponse.json(
          { error: 'File is required' },
          { status: 400 }
        )
      }

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]

      if (!allowedTypes.includes(file.type)) {
        return NextResponse.json(
          { error: 'Invalid file type. Allowed: PDF, JPG, PNG, DOC, DOCX' },
          { status: 400 }
        )
      }

      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'File size too large. Maximum 10MB allowed.' },
          { status: 400 }
        )
      }

      // Generate unique filename
      const fileId = uuidv4()
      const fileExtension = path.extname(file.name)
      const fileName = `${fileId}${fileExtension}`
      const filePath = `uploads/quotes/${numericQuoteId}/${fileName}`
      const fullPath = path.join(process.cwd(), 'public', filePath)

      // Create directory if it doesn't exist
      await mkdir(path.dirname(fullPath), { recursive: true })

      // Save file
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(fullPath, buffer)

      // Add attachment to database
      const attachment = await addQuoteAttachment({
        quote_id: numericQuoteId,
        file_name: file.name,
        file_path: `/${filePath}`,
        file_size: file.size,
        file_type: file.type,
        uploaded_by: parseInt(user.id)
      })

      if (!attachment) {
        return NextResponse.json(
          { error: 'Failed to save attachment record' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        attachment
      })

    } else {
      // Handle JSON data (legacy support)
      const data = await request.json()
      
      const { file_name, file_path, file_size, file_type } = data
      
      if (!file_name || !file_path) {
        return NextResponse.json(
          { error: 'file_name and file_path are required' },
          { status: 400 }
        )
      }
      
      const attachment = await addQuoteAttachment({
        quote_id: numericQuoteId,
        file_name,
        file_path,
        file_size,
        file_type,
        uploaded_by: parseInt(user.id)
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
    }
  } catch (error) {
    console.error('Add attachment error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get quote with attachments - handle both string quote IDs and numeric IDs
    let quote
    if (isNaN(parseInt(id))) {
      // Handle string quote ID like "QTE-20250819-0003"
      quote = await getQuoteByQuoteId(id)
    } else {
      // Handle numeric ID
      const numericId = parseInt(id)
      quote = await getQuoteById(numericId)
    }
    
    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // For customers, only allow access to their own quotes
    // For admin users, allow access to all quotes
    const userIdNum = parseInt(user.id)
    if (user.role === 'CUSTOMER' && quote.user_id !== userIdNum) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      success: true,
      attachments: quote.attachments || []
    })

  } catch (error) {
    console.error('Get attachments error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}