import { NextRequest, NextResponse } from 'next/server'
import { getDetailedCustomer, getDetailedCustomerByOrganizationId, updateCustomer } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const customerId = parseInt(id)
    const scope = new URL(request.url).searchParams.get('scope')
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const customer = scope === 'organization'
      ? await getDetailedCustomerByOrganizationId(customerId)
      : await getDetailedCustomer(customerId)
    
    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      customer
    })

  } catch (error) {
    console.error('Error fetching customer details:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const customerId = parseInt(id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const updateData = await request.json()
    
    // Validate required fields based on what's being updated
    if (updateData.company !== undefined && !updateData.company.trim()) {
      return NextResponse.json(
        { success: false, error: 'Company name is required' },
        { status: 400 }
      )
    }

    if (updateData.email !== undefined && !updateData.email.trim()) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      )
    }

    // Get current customer for comparison
    const currentCustomer = await prisma.user.findUnique({ where: { id: customerId } })

    const updatedCustomer = await updateCustomer(customerId, updateData)
    
    if (!updatedCustomer) {
      return NextResponse.json(
        { success: false, error: 'Failed to update customer' },
        { status: 500 }
      )
    }

    // Create per-field system notes showing actual changes
    const notePromises: Promise<any>[] = []

    if (currentCustomer) {
      const fieldLabels: Record<string, string> = {
        firstName: 'First Name',
        lastName: 'Last Name',
        email: 'Email',
        phone: 'Phone',
        company: 'Company',
        status: 'Status',
        role: 'Role',
      }

      const formatValue = (val: any): string => {
        if (val === null || val === undefined || val === '') return '(empty)'
        return String(val)
      }

      for (const [key, label] of Object.entries(fieldLabels)) {
        if (!(key in updateData)) continue
        const oldRaw = (currentCustomer as any)[key]
        const newRaw = updateData[key]
        const oldVal = key === 'status'
          ? formatValue(oldRaw).toLowerCase()
          : formatValue(oldRaw)
        const newVal = key === 'status'
          ? formatValue(newRaw).toLowerCase()
          : formatValue(newRaw)

        if (oldVal !== newVal) {
          notePromises.push(prisma.customerNote.create({
            data: {
              customerId,
              content: `${label} changed from "${oldVal}" to "${newVal}"`,
              type: 'SYSTEM_UPDATE',
              authorName: 'System',
              activityType: key === 'status' ? 'status_change' : 'profile_update',
              oldValue: oldVal,
              newValue: newVal,
              isInternal: true
            }
          }))
        }
      }
    }

    if (notePromises.length > 0) await Promise.all(notePromises)

    // Sync admin customer updates to Zoho contact.
    try {
      const latestUser = await prisma.user.findUnique({
        where: { id: customerId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          company: true,
          phone: true,
          billingAddress: true,
          role: true,
          zohoContactId: true,
          zohoBillingAddressId: true,
        },
      })

      if (latestUser && latestUser.role === 'CUSTOMER') {
        if (latestUser.zohoContactId) {
          const zohoResult = await zohoBooksService.updateContactFromUser(
            latestUser.zohoContactId,
            {
              firstName: latestUser.firstName,
              lastName: latestUser.lastName,
              email: latestUser.email,
              company: latestUser.company,
              phone: latestUser.phone,
              billingAddress: (latestUser.billingAddress as any) || undefined,
            }
          )

          if (zohoResult.billingAddressId && zohoResult.billingAddressId !== latestUser.zohoBillingAddressId) {
            await prisma.user.update({
              where: { id: latestUser.id },
              data: { zohoBillingAddressId: zohoResult.billingAddressId },
            })
          }
          if (zohoResult.contactId && zohoResult.contactId !== latestUser.zohoContactId) {
            await prisma.user.update({
              where: { id: latestUser.id },
              data: { zohoContactId: zohoResult.contactId },
            })
          }

          await logZohoSyncEvent({
            entity: 'customer_contact_create',
            status: 'success',
            message: 'Admin customer update synced to existing Zoho contact',
            metadata: {
              userId: latestUser.id,
              zohoContactId: latestUser.zohoContactId,
              mode: 'update',
            },
          })
        } else {
          const zohoResult = await zohoBooksService.createContactFromUser({
            firstName: latestUser.firstName,
            lastName: latestUser.lastName,
            email: latestUser.email,
            company: latestUser.company,
            phone: latestUser.phone,
            billingAddress: (latestUser.billingAddress as any) || undefined,
          })

          await prisma.user.update({
            where: { id: latestUser.id },
            data: {
              zohoContactId: zohoResult.contactId,
              zohoBillingAddressId: zohoResult.billingAddressId,
            },
          })

          await logZohoSyncEvent({
            entity: 'customer_contact_create',
            status: 'success',
            message: 'Admin customer update synced by creating Zoho contact',
            metadata: {
              userId: latestUser.id,
              zohoContactId: zohoResult.contactId,
              mode: 'create',
            },
          })
        }
      }
    } catch (zohoError) {
      await logZohoSyncEvent({
        entity: 'customer_contact_create',
        status: 'error',
        message: 'Failed syncing admin customer update to Zoho',
        metadata: {
          customerId,
          error: zohoError instanceof Error ? zohoError.message : String(zohoError),
        },
      })
    }

    return NextResponse.json({
      success: true,
      customer: updatedCustomer
    })

  } catch (error) {
    console.error('Error updating customer:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const customerId = parseInt(id)

    if (isNaN(customerId)) {
      return NextResponse.json({ success: false, error: 'Invalid customer ID' }, { status: 400 })
    }

    const { user } = await getAuth()
    const deletedById = user?.id ? parseInt(String(user.id), 10) : undefined
    const now = new Date()

    // Soft-delete main customer.
    // Legacy implementation attempted to also delete `parentUserId` sub-users.
    // `parentUserId` does not exist in the current Prisma schema.
    const ids = [customerId]

    await prisma.user.updateMany({
      where: { id: { in: ids }, deletedAt: null },
      data: { deletedAt: now, deletedById: Number.isNaN(deletedById as number) ? null : (deletedById as number) },
    })

    return NextResponse.json({ success: true, message: 'Customer deleted successfully' })
  } catch (error) {
    console.error('Admin delete customer error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}