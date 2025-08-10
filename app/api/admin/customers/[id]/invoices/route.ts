import { NextRequest, NextResponse } from 'next/server'
import { getCustomerInvoices } from '@/lib/admin/customers'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const offset = parseInt(url.searchParams.get('offset') || '0')
    const status = url.searchParams.get('status')

    const invoices = await getCustomerInvoices(customerId, {
      limit,
      offset,
      status: status || undefined
    })

    return NextResponse.json({
      success: true,
      invoices
    })

  } catch (error) {
    console.error('Error fetching customer invoices:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}