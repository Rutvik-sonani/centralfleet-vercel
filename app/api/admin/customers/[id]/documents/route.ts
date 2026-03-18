import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const customerId = parseInt(id)

    if (isNaN(customerId)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 })
    }

    const customer = await prisma.user.findFirst({
      where: { id: customerId, deletedAt: null }
    })

    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      )
    }

    const documents = await prisma.customerDocument.findMany({
      where: { customerId },
      orderBy: { uploadedAt: 'desc' },
      include: {
        uploader: { select: { firstName: true, lastName: true } }
      }
    })

    return NextResponse.json({
      success: true,
      documents: documents.map(doc => ({
        ...doc,
        uploader: doc.uploader ? { name: `${doc.uploader.firstName} ${doc.uploader.lastName}` } : undefined
      })),
      total: documents.length
    })

  } catch (error) {
    console.error('Error in GET /api/admin/customers/[id]/documents:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const customerId = parseInt(id)

    if (isNaN(customerId)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 })
    }

    const customer = await prisma.user.findFirst({
      where: { id: customerId, deletedAt: null }
    })

    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const name = formData.get('name') as string
    const type = formData.get('type') as string
    const expiryDate = formData.get('expiryDate') as string
    const description = formData.get('description') as string
    const uploadedBy = formData.get('uploadedBy') as string

    if (!file || !name || !type || !uploadedBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: file, name, type, uploadedBy' },
        { status: 400 }
      )
    }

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

    const fileId = uuidv4()
    const fileExtension = path.extname(file.name)
    const fileName = `${fileId}${fileExtension}`
    const filePath = `uploads/customers/${customerId}/documents/${fileName}`
    const fullPath = path.join(process.cwd(), 'public', filePath)

    await mkdir(path.dirname(fullPath), { recursive: true })

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(fullPath, buffer)

    const document = await prisma.customerDocument.create({
      data: {
        id: fileId,
        customerId,
        name,
        type: type as any, // DocumentType enum
        url: `/${filePath}`,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        status: 'VALID',
        fileSize: file.size,
        mimeType: file.type,
        description: description || null,
        uploadedBy: parseInt(uploadedBy)
      },
      include: {
        uploader: { select: { firstName: true, lastName: true } }
      }
    })

    // System note: document uploaded
    await prisma.customerNote.create({
      data: {
        customerId,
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
      document: {
        ...document,
        uploader: document.uploader ? { name: `${document.uploader.firstName} ${document.uploader.lastName}` } : undefined
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Error in POST /api/admin/customers/[id]/documents:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
