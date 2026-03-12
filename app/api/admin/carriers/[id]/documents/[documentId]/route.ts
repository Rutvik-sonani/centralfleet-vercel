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
    const { id: carrierId, documentId } = await params

    const document = await prisma.carrierDocument.findUnique({
      where: { id: documentId }
    })

    if (!document || document.carrierId !== carrierId) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404 }
      )
    }

    await prisma.carrierDocument.delete({
      where: { id: documentId }
    })

    // System note: document deleted
    await prisma.carrierNote.create({
      data: {
        carrierId,
        content: `Document "${document.name}" was deleted`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'document_deleted',
        isInternal: true
      }
    })

    return NextResponse.json({ success: true, message: 'Document deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE carrier document:', error)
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
    const { id: carrierId, documentId } = await params

    const document = await prisma.carrierDocument.findUnique({
      where: { id: documentId }
    })

    if (!document || document.carrierId !== carrierId) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404 }
      )
    }

    const { name, type, description } = await request.json()

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name' },
        { status: 400 }
      )
    }

    const updatedDocument = await prisma.carrierDocument.update({
      where: { id: documentId },
      data: {
        name,
        type: type.toUpperCase() as any,
        description: description || null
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

      const updates = { name, type: type.toUpperCase(), description }

      for (const [key, label] of Object.entries(fieldLabels)) {
        const oldVal = formatValue((document as any)[key])
        const newVal = formatValue((updates as any)[key])
        
        if (oldVal !== newVal) {
          notePromises.push(prisma.carrierNote.create({
            data: {
              carrierId,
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
      await prisma.carrierNote.create({
        data: {
          carrierId,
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
      document: updatedDocument
    })
  } catch (error) {
    console.error('Error in PUT carrier document:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
