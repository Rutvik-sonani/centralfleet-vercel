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
import { getAuth } from '@/lib/auth'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'
import { canAccessRelatedOrganization } from '@/lib/admin/organization-ids'

async function canAccessInvoice(user: any, invoice: any): Promise<boolean> {
  if (!user || !invoice) return false
  if (user.role === 'ADMIN') return true

  const userIdNum = parseInt(user.id)
  const orgInfo = await getOrganizationInfo(userIdNum)
  const organizationUserIds = await getOrganizationUserIds(userIdNum)

  if (orgInfo && invoice.organizationId) {
    return canAccessRelatedOrganization(orgInfo.organizationId, invoice.organizationId)
  }

  return organizationUserIds.includes(invoice.userId)
}

/** Map Prisma user (camelCase) to customer shape (snake_case) for draft invoice — same as invoice details page. */
function draftUserToCustomer(user: { id: number; firstName: string; lastName: string; email: string; company: string; phone?: string; billingAddress?: { address?: string; street?: string; city?: string; province?: string; postalCode?: string } } | null | undefined) {
  if (!user) return undefined
  const billing = user.billingAddress as { address?: string; street?: string; city?: string; province?: string; postalCode?: string } | null | undefined
  return {
    id: user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email,
    company: user.company,
    phone: user.phone ?? undefined,
    billing_address: billing ? { street: billing.street ?? billing.address, city: billing.city, province: billing.province, postal_code: billing.postalCode } : undefined
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    
    let invoice
    
    // Check if id is an invoice_id string (starts with INV-) or numeric id
    if (id.startsWith('INV-')) {
      // If status=draft is specified, check draft invoice table first
      if (status === 'draft') {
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
              customer: draftUserToCustomer(draftInvoice.order?.user),
              user: draftInvoice.user
            }
          }
        } catch (draftError) {
          console.warn('Error fetching draft invoice:', draftError)
        }
      } else {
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
      }
    } else {
      const numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid invoice ID' },
          { status: 400 }
        )
      }
      
      // If status=draft is specified, check draft invoice table first for numeric ID
      if (status === 'draft') {
        try {
          const { getDraftInvoiceById } = await import('@/lib/invoices')
          const draftInvoice = await getDraftInvoiceById(numericId)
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
              customer: draftUserToCustomer(draftInvoice.order?.user),
              user: draftInvoice.user
            }
          }
        } catch (draftError) {
          console.warn('Error fetching draft invoice by numeric ID:', draftError)
        }
      }
      
      // If no draft invoice found or status is not draft, try regular invoice
      if (!invoice) {
        invoice = await getInvoiceById(numericId)
      }
    }
    
    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    const hasAccess = await canAccessInvoice(user, invoice)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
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
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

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
    
    const currentInvoice = await getInvoiceById(numericId)
    if (!currentInvoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    const hasAccess = await canAccessInvoice(user, currentInvoice)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Helper to write a system note for this invoice
    const writeInvoiceSystemNote = async (invoiceIdNum: number, content: string, activityType?: string) => {
      try {
        const { prisma } = await import('@/lib/prisma')
        await prisma.invoiceNote.create({
          data: {
            invoiceId: invoiceIdNum,
            content,
            type: 'MANUAL',
            activityType: activityType || undefined,
            isInternal: true,
            authorName: 'System'
          }
        })
      } catch (e) {
        console.warn('Failed to write system note for invoice:', e)
      }
    }

    // Handle section-specific updates
    if (data.action) {
      switch (data.action) {
        case 'add_note':
          if (!data.content || !data.content.trim()) {
            return NextResponse.json(
              { error: 'Note content is required' },
              { status: 400 }
            )
          }

          // Create note directly with Prisma
          const { prisma } = await import('@/lib/prisma')
          const note = await prisma.invoiceNote.create({
            data: {
              invoiceId: numericId,
              content: data.content.trim(),
              type: 'MANUAL',
              authorId: data.author_id,
              authorName: data.author_name || 'Admin',
              isInternal: true
            }
          })

          // Transform note for frontend
          const transformedNote = {
            id: note.id,
            content: note.content,
            type: note.type,
            authorName: note.authorName,
            timestamp: note.createdAt.toLocaleDateString('en-US', {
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

        case 'update_customer':
          const updatedCustomerInvoice = await updateCustomerInfo(numericId, data.customer_data)
          if (!updatedCustomerInvoice) {
            return NextResponse.json(
              { error: 'Failed to update customer information' },
              { status: 500 }
            )
          }
          await writeInvoiceSystemNote(numericId, 'Customer information updated', 'customer_update')
          // Return refreshed invoice with invoiceNotes
          const refreshedCustomer = await getInvoiceById(numericId)
          return NextResponse.json({
            success: true,
            invoice: refreshedCustomer || updatedCustomerInvoice
          })
        
        case 'update_details':
          const updatedDetailsInvoice = await updateInvoiceDetails(numericId, data)
          if (!updatedDetailsInvoice) {
            return NextResponse.json(
              { error: 'Failed to update invoice details' },
              { status: 500 }
            )
          }
          await writeInvoiceSystemNote(numericId, 'Invoice details updated', 'details_update')
          const refreshedDetails = await getInvoiceById(numericId)
          return NextResponse.json({
            success: true,
            invoice: refreshedDetails || updatedDetailsInvoice
          })
        
        case 'update_line_items':
          const updatedLineItemsInvoice = await updateInvoiceLineItems(numericId, data.line_items)
          if (!updatedLineItemsInvoice) {
            return NextResponse.json(
              { error: 'Failed to update line items' },
              { status: 500 }
            )
          }
          await writeInvoiceSystemNote(numericId, 'Line items updated', 'line_items_update')
          const refreshedLineItems = await getInvoiceById(numericId)
          return NextResponse.json({
            success: true,
            invoice: refreshedLineItems || updatedLineItemsInvoice
          })
        
        case 'update_terms':
          const updatedTermsInvoice = await updateInvoiceTermsOnly(numericId, data.terms)
          if (!updatedTermsInvoice) {
            return NextResponse.json(
              { error: 'Failed to update terms' },
              { status: 500 }
            )
          }
          await writeInvoiceSystemNote(numericId, 'Terms updated', 'terms_update')
          const refreshedTerms = await getInvoiceById(numericId)
          return NextResponse.json({
            success: true,
            invoice: refreshedTerms || updatedTermsInvoice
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
    
    // Capture original status for comparison
    const { prisma } = await import('@/lib/prisma')
    const original = await prisma.invoice.findUnique({ where: { id: numericId }, select: { status: true } })
    const updatedInvoice = await updateInvoiceStatus(numericId, data.status, data.payment_data)
    
    if (!updatedInvoice) {
      return NextResponse.json(
        { error: 'Failed to update invoice or invoice not found' },
        { status: 404 }
      )
    }
    
    // Write system note if status changed
    try {
      const oldStatus = (original?.status as unknown as string | undefined)?.toString().toLowerCase()
      const newStatus = (updatedInvoice?.status as unknown as string | undefined)?.toString().toLowerCase()
      if (oldStatus && newStatus && oldStatus !== newStatus) {
        await writeInvoiceSystemNote(numericId, `Status changed: ${oldStatus} -> ${newStatus}`, 'status_change')
      }
    } catch (e) {
      console.warn('Failed to write status change note for invoice:', e)
    }

    // Return refreshed invoice with invoiceNotes included
    const refreshed = await getInvoiceById(numericId)
    return NextResponse.json({
      success: true,
      invoice: refreshed || updatedInvoice
    })
  } catch (error) {
    console.error('Update invoice error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}