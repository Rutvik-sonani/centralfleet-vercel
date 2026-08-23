import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getQuoteById, getQuoteByQuoteId } from '@/lib/quotes'

// GET - Fetch all documents for a quote
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Get the numeric quote ID
    let numericQuoteId: number
    if (isNaN(parseInt(id))) {
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericQuoteId = quote.id
    } else {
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

    // Fetch documents from database
    const documents = await prisma.quote_documents.findMany({
      where: { quote_id: numericQuoteId },
      include: {
        users: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { uploaded_at: 'desc' }
    })

    return NextResponse.json({
      success: true,
      documents: documents.map(doc => ({
        id: doc.id,
        name: doc.name,
        type: doc.type,
        url: doc.url,
        uploadedAt: doc.uploaded_at,
        fileSize: doc.file_size,
        mimeType: doc.mime_type,
        uploader: {
          id: doc.users.id.toString(),
          first_name: doc.users.firstName,
          last_name: doc.users.lastName,
          email: doc.users.email,
          role: doc.users.role
        }
      }))
    })

  } catch (error) {
    console.error('Error fetching quote documents:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Upload new document for a quote
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Get the numeric quote ID
    let numericQuoteId: number
    if (isNaN(parseInt(id))) {
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericQuoteId = quote.id
    } else {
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

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const name = formData.get('name') as string
    const type = formData.get('type') as string
    const vehicleId = formData.get('vehicle_id') as string

    if (!file || !name || !type) {
      return NextResponse.json(
        { error: 'Missing required fields: file, name, type' },
        { status: 400 }
      )
    }

    // Validate vehicle_id if provided
    let numericVehicleId: number | null = null
    if (vehicleId && vehicleId !== '') {
      numericVehicleId = parseInt(vehicleId)
      if (isNaN(numericVehicleId)) {
        return NextResponse.json(
          { error: 'Invalid vehicle_id' },
          { status: 400 }
        )
      }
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

    // Validate document type
    const validDocumentTypes = [
      'INSURANCE', 'REGISTRATION', 'LICENSE', 'CERTIFICATE', 
      'CONTRACT', 'INVOICE', 'BILL_OF_LADING', 'DELIVERY_RECEIPT', 
      'PHOTO', 'DAMAGE_REPORT', 'INSPECTION', 'RELEASE_FORM', 'OTHER'
    ]

    if (!validDocumentTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid document type' },
        { status: 400 }
      )
    }

    // Convert string type to proper enum value
    let documentType: any
    switch (type) {
      case 'INSURANCE':
        documentType = 'INSURANCE'
        break
      case 'REGISTRATION':
        documentType = 'REGISTRATION'
        break
      case 'LICENSE':
        documentType = 'LICENSE'
        break
      case 'CERTIFICATE':
        documentType = 'CERTIFICATE'
        break
      case 'CONTRACT':
        documentType = 'contract'
        break
      case 'INVOICE':
        documentType = 'invoice'
        break
      case 'BILL_OF_LADING':
        documentType = 'bill_of_lading'
        break
      case 'DELIVERY_RECEIPT':
        documentType = 'delivery_receipt'
        break
      case 'PHOTO':
        documentType = 'photo'
        break
      case 'DAMAGE_REPORT':
        documentType = 'damage_report'
        break
      case 'INSPECTION':
        documentType = 'inspection'
        break
      case 'RELEASE_FORM':
        documentType = 'release_form'
        break
      case 'OTHER':
        documentType = 'OTHER'
        break
      default:
        return NextResponse.json(
          { error: 'Invalid document type' },
          { status: 400 }
        )
    }

    // Generate unique filename
    const fileId = uuidv4()
    const fileExtension = path.extname(file.name)
    const fileName = `${fileId}${fileExtension}`
    const filePath = `uploads/quotes/${numericQuoteId}/documents/${fileName}`
    const fullPath = path.join(process.cwd(), 'public', filePath)

    // Create directory if it doesn't exist
    await mkdir(path.dirname(fullPath), { recursive: true })

    // Save file
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(fullPath, buffer)

    // Create document record in database
    const document = await prisma.quote_documents.create({
      data: {
        id: uuidv4(),
        quote_id: numericQuoteId,
        vehicle_id: numericVehicleId,
        name,
        type: documentType,
        url: `/${filePath}`,
        uploaded_at: new Date(),
        file_size: file.size,
        mime_type: file.type,
        uploaded_by: parseInt(user.id)
      },
      include: {
        users: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Document uploaded successfully',
      document: {
        id: document.id,
        name: document.name,
        type: document.type,
        url: document.url,
        uploadedAt: document.uploaded_at,
        fileSize: document.file_size,
        mimeType: document.mime_type,
        uploader: {
          id: document.users.id.toString(),
          first_name: document.users.firstName,
          last_name: document.users.lastName,
          email: document.users.email,
          role: document.users.role
        }
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Error uploading quote document:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
