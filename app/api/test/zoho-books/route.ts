import { NextRequest, NextResponse } from 'next/server'
import { zohoBooksService } from '@/lib/services/zoho-books-service'

export async function GET(request: NextRequest) {
  try {
    // Test connection to Zoho Books
    const isConnected = await zohoBooksService.testConnection();
    
    if (!isConnected) {
      return NextResponse.json({
        success: false,
        error: 'Failed to connect to Zoho Books API'
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Zoho Books API connection successful',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Zoho Books test error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action, data } = await request.json();

    switch (action) {
      case 'create_contact':
        if (!data.firstName || !data.lastName || !data.email || !data.company) {
          return NextResponse.json({
            success: false,
            error: 'Missing required fields: firstName, lastName, email, company'
          }, { status: 400 });
        }

        const createResult = await zohoBooksService.createContactFromUser(data);
        return NextResponse.json({
          success: true,
          message: 'Contact created successfully',
          data: createResult
        });

      case 'update_contact':
        if (!data.contactId || !data.firstName || !data.lastName || !data.email || !data.company) {
          return NextResponse.json({
            success: false,
            error: 'Missing required fields: contactId, firstName, lastName, email, company'
          }, { status: 400 });
        }

        const updateResult = await zohoBooksService.updateContactFromUser(data.contactId, data);
        return NextResponse.json({
          success: true,
          message: 'Contact updated successfully',
          data: updateResult
        });

      case 'get_contact':
        if (!data.contactId) {
          return NextResponse.json({
            success: false,
            error: 'Missing required field: contactId'
          }, { status: 400 });
        }

        const contact = await zohoBooksService.getContact(data.contactId);
        return NextResponse.json({
          success: true,
          message: 'Contact retrieved successfully',
          data: contact
        });

      case 'create_invoice':
        if (!data.customer_id || !data.line_items || !Array.isArray(data.line_items)) {
          return NextResponse.json({
            success: false,
            error: 'Missing required fields: customer_id, line_items (array)'
          }, { status: 400 });
        }

        const invoiceResult = await zohoBooksService.createInvoice({
          customer_id: data.customer_id,
          date: data.date || new Date().toISOString().split('T')[0],
          is_discount_before_tax: true,
          discount_type: "item_level",
          is_inclusive_tax: false,
          exchange_rate: 1,
          line_items: data.line_items,
          notes: data.notes || "Test invoice from Central Fleet system",
          terms: data.terms || "Terms & Conditions apply",
          billing_address_id: data.billing_address_id
        });

        return NextResponse.json({
          success: true,
          message: 'Invoice created successfully',
          data: {
            invoiceId: invoiceResult.invoice.invoice_id,
            invoiceNumber: invoiceResult.invoice.invoice_number,
            customerId: invoiceResult.invoice.customer_id,
            status: invoiceResult.invoice.status,
            total: invoiceResult.invoice.total
          }
        });

      case 'get_invoice':
        if (!data.invoiceId) {
          return NextResponse.json({
            success: false,
            error: 'Missing required field: invoiceId'
          }, { status: 400 });
        }

        const invoice = await zohoBooksService.getInvoice(data.invoiceId);
        return NextResponse.json({
          success: true,
          message: 'Invoice retrieved successfully',
          data: invoice
        });

      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action. Supported actions: create_contact, update_contact, get_contact, create_invoice, get_invoice'
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Zoho Books test error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}