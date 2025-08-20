import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { getAuth } from '@/lib/auth'
import { addOrderAttachment, getOrderById } from '@/lib/orders'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Get the numeric order ID
    let numericOrderId: number
    if (isNaN(parseInt(id))) {
      // Handle string order ID like "ORD-20250819-0003"
      const order = await getOrderById(id)
      if (!order) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        )
      }
      numericOrderId = order.id
    } else {
      // Handle numeric ID
      numericOrderId = parseInt(id)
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
      const filePath = `uploads/orders/${numericOrderId}/${fileName}`
      const fullPath = path.join(process.cwd(), 'public', filePath)

      // Create directory if it doesn't exist
      await mkdir(path.dirname(fullPath), { recursive: true })

      // Save file
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(fullPath, buffer)

      // Add attachment to database
      const attachment = await addOrderAttachment({
        order_id: numericOrderId,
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
      
      const attachment = await addOrderAttachment({
        order_id: numericOrderId,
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
    console.error('Add order attachment error:', error)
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

    // Get order with attachments
    let order
    if (isNaN(parseInt(id))) {
      // Handle string order ID like "ORD-20250819-0003"
      order = await getOrderById(id)
    } else {
      // Handle numeric ID
      const numericId = parseInt(id)
      order = await getOrderById(numericId)
    }
    
    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // For customers, only allow access to their own orders
    // For admin users, allow access to all orders
    const userIdNum = parseInt(user.id)
    if (user.role === 'CUSTOMER' && order.user_id !== userIdNum) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      success: true,
      attachments: order.attachments || []
    })

  } catch (error) {
    console.error('Get order attachments error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}