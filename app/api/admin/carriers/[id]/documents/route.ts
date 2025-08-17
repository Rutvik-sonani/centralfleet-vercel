import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { requireAdmin } from '@/lib/middleware/auth'

// GET - Fetch all documents for a carrier
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const carrierId = params.id

    // Verify carrier exists
    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId }
    })

    if (!carrier) {
      return NextResponse.json(
        { success: false, error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // For now, return mock data since we haven't set up the schema yet
    const mockDocuments = [
      {
        id: 'doc1',
        carrierId,
        name: 'Insurance Certificate',
        type: 'INSURANCE',
        url: '/uploads/carriers/mock/insurance.pdf',
        uploadedAt: new Date().toISOString(),
        expiryDate: new Date(2025, 0, 1).toISOString(),
        status: 'VALID',
        fileSize: 1024 * 1024,
        mimeType: 'application/pdf',
        description: 'Primary insurance certificate'
      },
      {
        id: 'doc2',
        carrierId,
        name: 'DOT Registration',
        type: 'REGISTRATION',
        url: '/uploads/carriers/mock/registration.pdf',
        uploadedAt: new Date().toISOString(),
        expiryDate: new Date(2024, 11, 31).toISOString(),
        status: 'VALID',
        fileSize: 512 * 1024,
        mimeType: 'application/pdf',
        description: 'DOT registration document'
      }
    ]

    return NextResponse.json({
      success: true,
      documents: mockDocuments,
      total: mockDocuments.length
    })

  } catch (error) {
    console.error('Error in GET /api/admin/carriers/[id]/documents:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Upload new document for carrier
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const carrierId = params.id

    // Verify carrier exists
    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId }
    })

    if (!carrier) {
      return NextResponse.json(
        { success: false, error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const name = formData.get('name') as string
    const type = formData.get('type') as string
    const expiryDate = formData.get('expiryDate') as string
    const description = formData.get('description') as string

    if (!file || !name || !type) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: file, name, type' },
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
        { success: false, error: 'Invalid file type' },
        { status: 400 }
      )
    }

    // Generate unique filename
    const fileId = uuidv4()
    const fileExtension = path.extname(file.name)
    const fileName = `${fileId}${fileExtension}`
    const filePath = `uploads/carriers/${carrierId}/documents/${fileName}`
    const fullPath = path.join(process.cwd(), 'public', filePath)

    // Create directory if it doesn't exist
    await mkdir(path.dirname(fullPath), { recursive: true })

    // Save file
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(fullPath, buffer)

    // For now, return mock response since we haven't set up the schema yet
    const mockDocument = {
      id: fileId,
      carrierId,
      name,
      type,
      url: `/${filePath}`,
      uploadedAt: new Date().toISOString(),
      expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null,
      status: 'PENDING',
      fileSize: file.size,
      mimeType: file.type,
      description: description || null
    }

    return NextResponse.json({
      success: true,
      message: 'Document uploaded successfully',
      document: mockDocument
    }, { status: 201 })

  } catch (error) {
    console.error('Error in POST /api/admin/carriers/[id]/documents:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
} 