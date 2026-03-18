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
    const carrier = await prisma.carrier.findFirst({
      where: { id: carrierId, deletedAt: null }
    })

    if (!carrier) {
      return NextResponse.json(
        { success: false, error: 'Carrier not found' },
        { status: 404 }
      )
    }

    const documents = await prisma.carrierDocument.findMany({
      where: { carrierId },
      orderBy: { uploadedAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      documents,
      total: documents.length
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
    const carrier = await prisma.carrier.findFirst({
      where: { id: carrierId, deletedAt: null }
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

    // Save to database
    const document = await prisma.carrierDocument.create({
      data: {
        id: fileId,
        carrierId,
        name,
        type: type.toUpperCase() as any, // DocumentType enum
        url: `/${filePath}`,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        status: 'PENDING',
        fileSize: file.size,
        mimeType: file.type,
        description: description || null
      }
    })

    // System note: document uploaded
    await prisma.carrierNote.create({
      data: {
        carrierId,
        content: `Document "${name}" was uploaded`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'document_uploaded',
        isInternal: true
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Document uploaded successfully',
      document: document
    }, { status: 201 })

  } catch (error) {
    console.error('Error in POST /api/admin/carriers/[id]/documents:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
} 