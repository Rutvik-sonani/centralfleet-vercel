import { NextRequest, NextResponse } from 'next/server'
import { getInvoiceById, getInvoiceByInvoiceId, updateInvoiceStatus } from '@/lib/invoices'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    let invoice
    
    // Check if id is an invoice_id string (starts with INV-) or numeric id
    if (id.startsWith('INV-')) {
      invoice = await getInvoiceByInvoiceId(id)
    } else {
      const numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid invoice ID' },
          { status: 400 }
        )
      }
      invoice = await getInvoiceById(numericId)
    }
    
    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      invoice
    })
  } catch (error) {
    console.error('Get invoice error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()
    
    let numericId: number
    
    // Check if id is an invoice_id string (starts with INV-) or numeric id
    if (id.startsWith('INV-')) {
      // First, get the invoice to find its numeric ID
      const invoice = await getInvoiceByInvoiceId(id)
      if (!invoice) {
        return NextResponse.json(
          { error: 'Invoice not found' },
          { status: 404 }
        )
      }
      numericId = invoice.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid invoice ID' },
          { status: 400 }
        )
      }
    }
    
    // Validate status if provided
    if (data.status) {
      const validStatuses = ['unpaid', 'paid', 'overdue', 'processing', 'cancelled']
      if (!validStatuses.includes(data.status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
    }
    
    const updatedInvoice = await updateInvoiceStatus(numericId, data.status, data.payment_data)
    
    if (!updatedInvoice) {
      return NextResponse.json(
        { error: 'Failed to update invoice or invoice not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      invoice: updatedInvoice
    })
  } catch (error) {
    console.error('Update invoice error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}