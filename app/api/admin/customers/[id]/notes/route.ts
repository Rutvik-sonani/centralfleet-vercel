import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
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
    
    // Check if customer exists
    const customer = await prisma.user.findFirst({
      where: { id: customerId, deletedAt: null }
    })

    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      )
    }

    const notes = await prisma.customerNote.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' }
    })

    // Transform notes for frontend
    const transformedNotes = notes.map(note => ({
      id: note.id,
      content: note.content,
      type: note.type,
      authorName: note.authorName,
      timestamp: new Date(note.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long', 
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
      author: note.authorName,
      createdAt: note.createdAt.toISOString()
    }))

    return NextResponse.json({
      success: true,
      notes: transformedNotes
    })
  } catch (error) {
    console.error('Error fetching customer notes:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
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

    const body = await request.json()
    const { content, author_id, author_name } = body

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Note content is required' },
        { status: 400 }
      )
    }

    // Check if customer exists
    const customer = await prisma.user.findFirst({
      where: { id: customerId, deletedAt: null }
    })

    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      )
    }

    const note = await prisma.customerNote.create({
      data: {
        customerId: customerId,
        content: content.trim(),
        type: 'MANUAL',
        authorId: author_id || null,
        authorName: author_name || 'Admin',
        isInternal: true
      }
    })

    const transformedNote = {
      id: note.id,
      content: note.content,
      type: note.type,
      authorName: note.authorName,
      timestamp: new Date(note.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long', 
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
      author: note.authorName,
      createdAt: note.createdAt.toISOString()
    }

    return NextResponse.json({
      success: true,
      note: transformedNote,
      message: 'Note added successfully'
    })
  } catch (error) {
    console.error('Error creating customer note:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
