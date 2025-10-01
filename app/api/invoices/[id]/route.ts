import { NextRequest, NextResponse } from 'next/server'
import { 
  getInvoiceById, 
  getInvoiceByInvoiceId, 
  updateInvoiceStatus,
  updateInvoiceDetails,
  updateCustomerInfo,
  updateInvoiceLineItems,
  updateInvoiceTermsOnly
} from '@/lib/invoices'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    let invoice
    
    // Check if id is an invoice_id string (starts with INV-) or numeric id
    if (id.startsWith('INV-')) {
      // First try to get regular invoice
      invoice = await getInvoiceByInvoiceId(id)
      
      // If not found, try to get draft invoice
      if (!invoice) {
        try {
          const { getDraftInvoiceByDraftInvoiceId } = await import('@/lib/invoices')
          const draftInvoice = await getDraftInvoiceByDraftInvoiceId(id)
          if (draftInvoice) {
            // Transform draft invoice to regular invoice format for display
            invoice = {
              id: draftInvoice.id,
              invoice_id: draftInvoice.draft_invoice_id,
              order_id: draftInvoice.order_id,
              user_id: draftInvoice.user_id,
              status: 'draft',
              issue_date: draftInvoice.issue_date,
              due_date: draftInvoice.due_date,
              paid_date: null,
              subtotal: draftInvoice.subtotal,
              tax_rate: draftInvoice.tax_rate,
              tax_amount: draftInvoice.tax_amount,
              total_amount: draftInvoice.total_amount,
              payment_method: null,
              payment_reference: null,
              terms: draftInvoice.terms,
              notes: draftInvoice.notes,
              created_at: draftInvoice.created_at,
              updated_at: draftInvoice.updated_at,
              gst_rate: draftInvoice.gst_rate,
              gst_amount: draftInvoice.gst_amount,
              qst_rate: draftInvoice.qst_rate,
              qst_amount: draftInvoice.qst_amount,
              hst_rate: draftInvoice.hst_rate,
              hst_amount: draftInvoice.hst_amount,
              pst_rate: draftInvoice.pst_rate,
              pst_amount: draftInvoice.pst_amount,
              from_company_name: draftInvoice.from_company_name,
              from_street_address: draftInvoice.from_street_address,
              from_city: draftInvoice.from_city,
              from_province: draftInvoice.from_province,
              from_postal_code: draftInvoice.from_postal_code,
              from_country: draftInvoice.from_country,
              from_phone: draftInvoice.from_phone,
              from_email: draftInvoice.from_email,
              from_tax_id: draftInvoice.from_tax_id,
              lineItems: draftInvoice.line_items || [],
              order: draftInvoice.order,
              customer: draftInvoice.order?.user,
              user: draftInvoice.user
            }
          }
        } catch (draftError) {
          console.error('Error fetching draft invoice:', draftError)
        }
      }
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
    
    // Handle section-specific updates
    if (data.action) {
      switch (data.action) {
        case 'update_customer':
          const updatedCustomerInvoice = await updateCustomerInfo(numericId, data.customer_data)
          if (!updatedCustomerInvoice) {
            return NextResponse.json(
              { error: 'Failed to update customer information' },
              { status: 500 }
            )
          }
          return NextResponse.json({
            success: true,
            invoice: updatedCustomerInvoice
          })
        
        case 'update_details':
          const updatedDetailsInvoice = await updateInvoiceDetails(numericId, data)
          if (!updatedDetailsInvoice) {
            return NextResponse.json(
              { error: 'Failed to update invoice details' },
              { status: 500 }
            )
          }
          return NextResponse.json({
            success: true,
            invoice: updatedDetailsInvoice
          })
        
        case 'update_line_items':
          const updatedLineItemsInvoice = await updateInvoiceLineItems(numericId, data.line_items)
          if (!updatedLineItemsInvoice) {
            return NextResponse.json(
              { error: 'Failed to update line items' },
              { status: 500 }
            )
          }
          return NextResponse.json({
            success: true,
            invoice: updatedLineItemsInvoice
          })
        
        case 'update_terms':
          const updatedTermsInvoice = await updateInvoiceTermsOnly(numericId, data.terms)
          if (!updatedTermsInvoice) {
            return NextResponse.json(
              { error: 'Failed to update terms' },
              { status: 500 }
            )
          }
          return NextResponse.json({
            success: true,
            invoice: updatedTermsInvoice
          })
        
        default:
          return NextResponse.json(
            { error: `Unknown action: ${data.action}` },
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