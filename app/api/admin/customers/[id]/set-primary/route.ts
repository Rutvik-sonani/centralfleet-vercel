import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import {
  OrganizationPrimaryUpdateError,
  setOrganizationPrimaryUser,
} from '@/lib/organization'

function parseContactUserId(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const raw = String(value)
  const normalized = raw.startsWith('customer-') ? raw.replace('customer-', '') : raw
  const id = parseInt(normalized, 10)
  return Number.isNaN(id) || id <= 0 ? null : id
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const organizationIdOrPrimaryUserId = parseInt(id, 10)
    if (Number.isNaN(organizationIdOrPrimaryUserId) || organizationIdOrPrimaryUserId <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const newPrimaryUserId = parseContactUserId(
      body?.contactUserId ?? body?.contactId ?? body?.userId
    )

    if (!newPrimaryUserId) {
      return NextResponse.json(
        { success: false, error: 'contactUserId is required' },
        { status: 400 }
      )
    }

    const result = await setOrganizationPrimaryUser(
      organizationIdOrPrimaryUserId,
      newPrimaryUserId
    )

    if (result.previousPrimaryUserId !== result.newPrimaryUserId) {
      await prisma.customerNote.create({
        data: {
          customerId: result.newPrimaryUserId,
          content: result.previousPrimaryName
            ? `Primary contact changed from "${result.previousPrimaryName}" to "${result.newPrimaryName}"`
            : `Primary contact set to "${result.newPrimaryName}"`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'primary_contact_updated',
          oldValue: result.previousPrimaryName,
          newValue: result.newPrimaryName,
          isInternal: true,
        },
      })
    }

    const alreadyPrimary = result.previousPrimaryUserId === result.newPrimaryUserId
    return NextResponse.json({
      success: true,
      ...result,
      message: alreadyPrimary
        ? `${result.newPrimaryName} is already the primary contact.`
        : `${result.newPrimaryName} is now the primary contact for ${result.organizationName}.`,
    })
  } catch (error) {
    if (error instanceof OrganizationPrimaryUpdateError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      )
    }

    console.error('Error setting organization primary contact:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
