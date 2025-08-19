import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function PATCH(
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

    // Only admin users can edit instructions
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const data = await request.json()
    const { pickup_instructions, delivery_instructions } = data

    // Validate input
    if (pickup_instructions === undefined && delivery_instructions === undefined) {
      return NextResponse.json(
        { error: 'At least one instruction field must be provided' },
        { status: 400 }
      )
    }

    // Find quote by either numeric ID or quote_id string
    let whereClause: any
    if (id.startsWith('QTE-')) {
      whereClause = { quoteId: id }
    } else {
      const numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
      whereClause = { id: numericId }
    }

    // Check if quote exists
    const existingQuote = await prisma.quote.findUnique({
      where: whereClause
    })

    if (!existingQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Prepare update data
    const updateData: any = {}
    if (pickup_instructions !== undefined) {
      updateData.pickupInstructions = pickup_instructions
    }
    if (delivery_instructions !== undefined) {
      updateData.deliveryInstructions = delivery_instructions
    }

    // Update quote
    const updatedQuote = await prisma.quote.update({
      where: whereClause,
      data: updateData
    })

    return NextResponse.json({
      success: true,
      quote: {
        id: updatedQuote.id,
        quoteId: updatedQuote.quoteId,
        pickup_instructions: updatedQuote.pickupInstructions,
        delivery_instructions: updatedQuote.deliveryInstructions
      }
    })

  } catch (error) {
    console.error('Update instructions error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}