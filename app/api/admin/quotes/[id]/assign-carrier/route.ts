import { NextRequest, NextResponse } from "next/server"
import { PrismaClient } from "@prisma/client"
import { getAuth } from "@/lib/auth"
import CarrierAssignmentService from "@/lib/admin/carrier-assignment"

const prisma = new PrismaClient()

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await getAuth()
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const quoteId = parseInt(params.id)
    const body = await request.json()
    const { carrierQuoteId, priority, notes } = body

    // Validate input
    if (!carrierQuoteId || !priority) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (priority !== 'primary' && priority !== 'backup') {
      return NextResponse.json({ error: 'Priority must be "primary" or "backup"' }, { status: 400 })
    }

    // Use business logic service for assignment
    const result = await CarrierAssignmentService.assignCarrier(quoteId, {
      carrierQuoteId,
      priority,
      notes,
      adminId: user.id
    })

    return NextResponse.json({
      success: true,
      data: result.assignment,
      warnings: result.validation.warnings,
      message: `Carrier successfully assigned as ${priority} carrier${result.validation.warnings.length > 0 ? ' (with warnings)' : ''}`
    })

  } catch (error) {
    console.error('Error assigning carrier:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Failed to assign carrier'
    }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await getAuth()
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const quoteId = parseInt(params.id)
    const { searchParams } = new URL(request.url)
    const carrierQuoteId = searchParams.get('carrierQuoteId')

    if (!carrierQuoteId) {
      return NextResponse.json({ error: 'Missing carrierQuoteId parameter' }, { status: 400 })
    }

    // Use business logic service for unassignment
    const result = await CarrierAssignmentService.unassignCarrier(quoteId, carrierQuoteId, user.id)

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Carrier assignment removed successfully'
    })

  } catch (error) {
    console.error('Error unassigning carrier:', error)
    return NextResponse.json({
      error: 'Failed to unassign carrier'
    }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await getAuth()
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const quoteId = parseInt(params.id)

    // Use business logic service to get assigned carriers
    const assignedCarriers = await CarrierAssignmentService.getAssignedCarriers(quoteId)

    return NextResponse.json({
      success: true,
      data: assignedCarriers
    })

  } catch (error) {
    console.error('Error fetching assigned carriers:', error)
    return NextResponse.json({
      error: 'Failed to fetch assigned carriers'
    }, { status: 500 })
  }
}