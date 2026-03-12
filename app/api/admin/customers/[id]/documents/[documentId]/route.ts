import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id, documentId } = await params
    const customerId = parseInt(id)

    if (isNaN(customerId)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 })
    }

    const document = await prisma.customerDocument.findUnique({
      where: { id: documentId }
    })

    if (!document || document.customerId !== customerId) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404 }
      )
    }

    await prisma.customerDocument.delete({
      where: { id: documentId }
    })

    // System note: document deleted
    await prisma.customerNote.create({
      data: {
        customerId,
        content: `Document "${document.name}" was deleted`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'document_deleted',
        isInternal: true
      }
    })

    return NextResponse.json({ success: true, message: 'Document deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/admin/customers/[id]/documents/[documentId]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id, documentId } = await params
    const customerId = parseInt(id)

    if (isNaN(customerId)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 })
    }

    const document = await prisma.customerDocument.findUnique({
      where: { id: documentId },
      include: {
        uploader: { select: { firstName: true, lastName: true } }
      }
    })

    if (!document || document.customerId !== customerId) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404 }
      )
    }

    const { name, type, description } = await request.json()

    if (!name || !type) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, type' },
        { status: 400 }
      )
    }

    const updatedDocument = await prisma.customerDocument.update({
      where: { id: documentId },
      data: {
        name,
        type: type as any,
        description: description || null
      },
      include: {
        uploader: { select: { firstName: true, lastName: true } }
      }
    })

    // Create per-field system notes for document changes
    const notePromises: Promise<any>[] = []
    
    if (document) {
      const fieldLabels: Record<string, string> = {
        name: 'Name',
        type: 'Type',
        description: 'Description'
      }

      const formatValue = (val: any): string => {
        if (val === null || val === undefined || val === '') return '(empty)'
        return String(val)
      }

      const updates = { name, type: type as string, description }

      for (const [key, label] of Object.entries(fieldLabels)) {
        const oldVal = formatValue((document as any)[key])
        const newVal = formatValue((updates as any)[key])
        
        if (oldVal !== newVal) {
          notePromises.push(prisma.customerNote.create({
            data: {
              customerId,
              content: `Document "${name}" updated: ${label} changed from "${oldVal}" to "${newVal}"`,
              type: 'SYSTEM_UPDATE',
              authorName: 'System',
              activityType: 'document_updated',
              oldValue: oldVal,
              newValue: newVal,
              isInternal: true
            }
          }))
        }
      }
    }

    if (notePromises.length > 0) {
      await Promise.all(notePromises)
    } else {
      // Fallback if no specific fields changed but update was called
      await prisma.customerNote.create({
        data: {
          customerId,
          content: `Document "${name}" was updated`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'document_updated',
          isInternal: true
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Document updated successfully',
      document: {
        ...updatedDocument,
        uploader: updatedDocument.uploader ? { name: `${updatedDocument.uploader.firstName} ${updatedDocument.uploader.lastName}` } : undefined
      }
    })
  } catch (error) {
    console.error('Error in PUT /api/admin/customers/[id]/documents/[documentId]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
