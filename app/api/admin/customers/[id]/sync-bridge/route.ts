import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { syncCustomerBridgeNow } from '@/lib/services/customer-webhook-service'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const customerId = parseInt(id, 10)

    if (Number.isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const organization = await prisma.organization.findUnique({
      where: { id: customerId },
      select: { id: true, primaryUserId: true },
    })

    const result = organization
      ? await syncCustomerBridgeNow({
          organizationId: organization.id,
          userId: organization.primaryUserId ?? undefined,
        })
      : await syncCustomerBridgeNow({ userId: customerId })

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to sync customer to the new app.' },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      organization_id: result.organization_id,
      customer_id: result.customer_id,
      contacts_synced: result.contacts_synced ?? 0,
      passwords_synced: result.passwords_synced ?? 0,
      locations_synced: result.locations_synced ?? 0,
      contacts_missing_password: result.contacts_missing_password ?? 0,
    })
  } catch (error) {
    console.error('Error syncing customer to new app:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
