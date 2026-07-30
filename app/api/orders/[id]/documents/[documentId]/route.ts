import { NextRequest, NextResponse } from 'next/server'
import { unlink } from 'fs/promises'
import path from 'path'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getOrderByOrderId } from '@/lib/orders'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  try {
    const { id, documentId } = await params

    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    let numericOrderId: number
    if (isNaN(parseInt(id))) {
      const order = await getOrderByOrderId(id)
      if (!order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      }
      numericOrderId = order.id
    } else {
      numericOrderId = parseInt(id)
    }

    const document = await prisma.order_documents.findUnique({
      where: { id: documentId },
    })

    if (!document || document.order_id !== numericOrderId) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404 }
      )
    }

    await prisma.order_documents.delete({
      where: { id: documentId },
    })

    // Best-effort cleanup of the local file under /public
    if (document.url?.startsWith('/uploads/')) {
      try {
        const fullPath = path.join(process.cwd(), 'public', document.url)
        await unlink(fullPath)
      } catch {
        // File may already be missing; DB record is already deleted
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Document deleted successfully',
    })
  } catch (error) {
    console.error('Error deleting order document:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
