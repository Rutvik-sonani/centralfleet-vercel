import { NextRequest, NextResponse } from 'next/server'
import { updateOrderStatus, updateOrderCarrier, deleteOrder } from '@/lib/admin/orders'
import { getOrderById } from '@/lib/orders'
import { getOrderNotes, createOrderNote } from '@/lib/admin/order-notes'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'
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
    const orderId = parseInt(id)
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      )
    }
    
    const order = await getOrderById(orderId)
    
    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Get order notes
    const notes = await getOrderNotes(orderId)
    
    // Get draft invoice if no regular invoices exist
    let draftInvoice = null
    if (!order.invoices || order.invoices.length === 0) {
      try {
        const { getDraftInvoiceByOrderId } = await import('@/lib/invoices')
        draftInvoice = await getDraftInvoiceByOrderId(orderId)
      } catch (error) {
        console.error('Error fetching draft invoice:', error)
        // Don't fail the request if draft invoice fetch fails
      }
    }
    
    return NextResponse.json({
      success: true,
      order: {
        ...order,
        internalNotes: notes,
        draftInvoice,
        // Include email notification settings
        emailCustomerOnStatusChange: order.emailCustomerOnStatusChange,
        emailCarrierOnStatusChange: order.emailCarrierOnStatusChange
      }
    })
  } catch (error) {
    console.error('Admin get order error:', error)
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
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const orderId = parseInt(id)
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      )
    }
    
    const data = await request.json()
    const { action, status, carrier_data, tracking_data, content, author_id, author_name, dispatch_instructions, orderData, carrierCost, notifyCustomer, notifyCarrier } = data
    
    let updatedOrder = null
    
    if (action === 'add_note') {
      if (!content || !content.trim()) {
        return NextResponse.json(
          { error: 'Note content is required' },
          { status: 400 }
        )
      }

      // Create note directly with Prisma
      const note = await prisma.orderNote.create({
        data: {
          orderId,
          content: content.trim(),
          type: 'MANUAL',
          authorId: author_id,
          authorName: author_name || 'Admin',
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
    } else if (action === 'update_status') {
      if (!status) {
        return NextResponse.json(
          { error: 'Status is required' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      updatedOrder = await updateOrderStatus(orderId, status, tracking_data, author_id, author_name, dispatch_instructions, notifyCustomer, notifyCarrier)
    } else if (action === 'update_carrier') {
      if (!carrier_data || !carrier_data.carrier_name) {
        return NextResponse.json(
          { error: 'Carrier information is required' },
          { status: 400 }
        )
      }
      
      updatedOrder = await updateOrderCarrier(orderId, carrier_data)

      // Keep order-level financial fields in sync when reassigning carrier.
      if (carrierCost !== undefined && carrierCost !== null) {
        const numericCarrierCost = Number(carrierCost)
        if (!Number.isNaN(numericCarrierCost) && numericCarrierCost >= 0) {
          const currentOrder = await prisma.order.findFirst({
            where: {
              id: orderId,
              deletedAt: null
            },
            include: {
              quote: {
                include: {
                  vehicles: true
                }
              }
            }
          })

          if (currentOrder) {
            const customerPrice = Number(currentOrder.customerPrice || 0)
            // For order detail view, carrierCost should reflect the selected quote amount for this order.
            const carrierCostPerVehicle = numericCarrierCost
            const margin = customerPrice - carrierCostPerVehicle
            const marginPercentage = customerPrice > 0 ? (margin / customerPrice) * 100 : 0

            await prisma.order.update({
              where: { id: orderId },
              data: {
                carrierCost: numericCarrierCost,
                carrierCostPerVehicle,
                margin,
                marginPercentage
              }
            })
          }
        }
      }
    } else if (action === 'dispatch_order') {
      // Combined dispatch operation for better performance
      if (!carrier_data || !carrier_data.carrier_name) {
        return NextResponse.json(
          { error: 'Carrier information is required for dispatch' },
          { status: 400 }
        )
      }

      // PO creation should happen only on the first dispatch action.
      // If the order was already CONFIRMED, we skip PO generation to avoid duplicates.
      const preDispatchOrder = await prisma.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        select: { status: true }
      })
      const wasAlreadyConfirmed = preDispatchOrder?.status
        ? String(preDispatchOrder.status).toLowerCase() === 'confirmed'
        : false
      const shouldCreatePo = !wasAlreadyConfirmed
      
      // Update carrier information first
      const carrierUpdate = await updateOrderCarrier(orderId, carrier_data)
      if (!carrierUpdate) {
        return NextResponse.json(
          { error: 'Failed to update carrier information' },
          { status: 500 }
        )
      }
      
      // Update carrier cost data if provided - this will populate the database fields
      if (carrierCost && carrierUpdate.quoteId) {
        const { updateCarrierCost } = await import('@/lib/carrier-cost')
        await updateCarrierCost(
          carrierUpdate.quoteId.toString(),
          carrierCost,
          carrier_data.carrier_id,
          true // updateStatus = true
        )
      }
      
      // Update order-level carrier cost fields directly
      if (carrierCost) {
        // Get current order to calculate margin
        const currentOrder = await prisma.order.findFirst({
          where: {
            id: orderId,
            deletedAt: null
          },
          include: { 
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        })
        
        if (currentOrder && currentOrder.customerPrice && currentOrder.quote?.vehicles) {
          const customerPrice = Number(currentOrder.customerPrice)
          const vehicleCount = currentOrder.quote.vehicles.length
          const carrierCostPerVehicle = carrierCost / vehicleCount
          const margin = customerPrice - carrierCostPerVehicle
          const marginPercentage = (margin / customerPrice) * 100

          // Update order fields directly
          await prisma.order.update({
            where: { id: orderId },
            data: {
              carrierCost: carrierCost,
              carrierCostPerVehicle: carrierCostPerVehicle, // For individual orders, this is the same as carrierCost
              margin: margin,
              marginPercentage: marginPercentage
            }
          })
        }
      }
      
      // Update status to confirmed with tracking data in parallel with async operations
      updatedOrder = await updateOrderStatus(orderId, 'confirmed', tracking_data, author_id, author_name, dispatch_instructions, notifyCustomer, notifyCarrier)

      if (shouldCreatePo) {
        try {
          // Fetch the order with Zoho-required relations.
          const orderForZoho = await prisma.order.findFirst({
            where: { id: orderId, deletedAt: null },
            include: {
              quote: true,
              assignedCarrierQuote: {
                include: {
                  carrier: true
                }
              }
            }
          })

          const zohoVendorId = orderForZoho?.assignedCarrierQuote?.carrier?.carrierExternalId || null
          const carrierName = orderForZoho?.assignedCarrierQuote?.carrier?.name || orderForZoho?.carrierName || 'Unknown Carrier'
          const rate = Number(orderForZoho?.carrierCost || 0)

          if (!orderForZoho) {
            await logZohoSyncEvent({
              entity: 'quote_vendor_po_create',
              status: 'info',
              message: 'Skipped vendor PO creation: order not found after dispatch',
              metadata: { orderId }
            })
          } else if (!zohoVendorId) {
            await logZohoSyncEvent({
              entity: 'quote_vendor_po_create',
              status: 'info',
              message: 'Skipped vendor PO creation: carrier missing Zoho vendor ID',
              metadata: {
                orderId: orderForZoho.orderId,
                quoteNumber: orderForZoho.quote?.quoteId
              }
            })
          } else if (!(rate > 0)) {
            await logZohoSyncEvent({
              entity: 'quote_vendor_po_create',
              status: 'info',
              message: 'Skipped vendor PO creation: carrier cost is missing or zero',
              metadata: {
                orderId: orderForZoho.orderId,
                quoteNumber: orderForZoho.quote?.quoteId,
                amount: rate
              }
            })
          } else {
            const poItemId = process.env.ZOHO_PO_ITEM_ID || process.env.ZOHO_PURCHASE_ITEM_ID
            const poAccountId = process.env.ZOHO_PO_ACCOUNT_ID || process.env.ZOHO_PURCHASE_ACCOUNT_ID
            const allowManualPoNumber = process.env.ZOHO_PO_ALLOW_MANUAL_NUMBER === 'true'

            const poRes = await zohoBooksService.createPurchaseOrder({
              vendor_id: zohoVendorId,
              ...(allowManualPoNumber ? { purchaseorder_number: `PO-${orderForZoho.orderId}` } : {}),
              date: new Date().toISOString().split('T')[0],
              line_items: [
                {
                  description: `Carrier charge for dispatched order ${orderForZoho.orderId}`,
                  rate,
                  quantity: 1,
                  tax_id: process.env.ZOHO_PO_TAX_ID || process.env.ZOHO_BILL_TAX_ID,
                  ...(poItemId ? { item_id: poItemId } : {}),
                  ...(poAccountId ? { account_id: poAccountId } : {})
                }
              ],
              notes: `Auto-generated PO for dispatched order ${orderForZoho.orderId}. Quote: ${orderForZoho.quote?.quoteId}. Carrier: ${carrierName}.`
            })

            await logZohoSyncEvent({
              entity: 'quote_vendor_po_create',
              status: 'success',
              message: 'Zoho vendor purchase order created for dispatched order',
              metadata: {
                orderId: orderForZoho.orderId,
                quoteNumber: orderForZoho.quote?.quoteId,
                carrierName,
                zohoVendorId,
                purchaseOrderId: poRes.purchaseorder.purchaseorder_id,
                purchaseOrderNumber: poRes.purchaseorder.purchaseorder_number,
                amount: rate
              }
            })
          }
        } catch (zohoPoError) {
          // Do not break the dispatch flow if Zoho PO creation fails.
          await logZohoSyncEvent({
            entity: 'quote_vendor_po_create',
            status: 'error',
            message: 'Failed to create Zoho vendor purchase order for dispatched order',
            metadata: {
              orderId,
              error: zohoPoError instanceof Error ? zohoPoError.message : String(zohoPoError)
            }
          })
        }
      }
    } else if (action === 'regenerate_invoice') {
      // Check if order exists
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        include: {
          invoices: {
            where: {
              deletedAt: null
            }
          },
          user: true,
          quote: {
            include: {
              vehicles: true
            }
          },
          vehicle: true
        }
      })

      if (!order) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        )
      }

      // Check if there are any invoices for this order
      if (!order.invoices || order.invoices.length === 0) {
        return NextResponse.json(
          { error: 'No invoice found for this order to regenerate' },
          { status: 400 }
        )
      }

      // Void all existing invoices for this order (set status to CANCELLED)
      await prisma.invoice.updateMany({
        where: {
          orderId: orderId,
          deletedAt: null
        },
        data: { status: 'CANCELLED' }
      })

      // Create a new invoice based on current order data
      console.log('🔄 Starting invoice regeneration for order:', orderId)
      const { createInvoiceForOrder } = await import('@/lib/invoices')
      console.log('📞 Calling createInvoiceForOrder...')
      const newInvoice = await createInvoiceForOrder(orderId)
      console.log('📋 createInvoiceForOrder result:', newInvoice ? `Invoice ${newInvoice.invoiceId} created` : 'null - failed')

      if (!newInvoice) {
        console.error('❌ Failed to create new invoice for order:', orderId)
        return NextResponse.json(
          { error: 'Failed to create new invoice' },
          { status: 500 }
        )
      }

      // Create a note about the invoice regeneration
      await prisma.orderNote.create({
        data: {
          orderId,
          content: `Invoice regenerated. Old invoice(s) have been voided and new invoice ${newInvoice.invoiceId} has been created.`,
          type: 'SYSTEM_UPDATE',
          authorId: author_id || null,
          authorName: author_name || 'System',
          isInternal: true
        }
      })

      // Get the updated order with the new invoice
      updatedOrder = await prisma.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        include: {
          vehicle: true,
          user: true,
          quote: true,
          assignedCarrierQuote: true,
          invoices: {
            where: {
              deletedAt: null
            }
          }
        }
      })

      return NextResponse.json({
        success: true,
        order: updatedOrder,
        invoice: newInvoice,
        message: 'Invoice regenerated successfully'
      })
    } else if (action === 'generate_invoice') {
      // Check if order exists
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        include: {
          invoices: {
            where: {
              deletedAt: null
            }
          },
          user: true,
          quote: {
            include: {
              vehicles: true
            }
          },
          vehicle: true
        }
      })

      if (!order) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        )
      }

      // Check if there are any existing invoices for this order
      if (order.invoices && order.invoices.length > 0) {
        return NextResponse.json(
          { error: 'Invoice already exists for this order' },
          { status: 400 }
        )
      }

      // Check if there's a draft invoice to generate from
      const { getDraftInvoiceByOrderId } = await import('@/lib/invoices')
      const draftInvoice = await getDraftInvoiceByOrderId(orderId)
      
      if (!draftInvoice) {
        return NextResponse.json(
          { error: 'No draft invoice found for this order' },
          { status: 400 }
        )
      }

      // Create a new invoice based on the draft invoice
      console.log('🔄 Starting invoice generation from draft for order:', orderId)
      const { createInvoiceForOrder } = await import('@/lib/invoices')
      console.log('📞 Calling createInvoiceForOrder...')
      const newInvoice = await createInvoiceForOrder(orderId)
      console.log('📋 createInvoiceForOrder result:', newInvoice ? `Invoice ${newInvoice.invoiceId} created` : 'null - failed')

      if (!newInvoice) {
        console.error('❌ Failed to create new invoice for order:', orderId)
        return NextResponse.json(
          { error: 'Failed to create new invoice' },
          { status: 500 }
        )
      }

      // Delete the draft invoice after successful generation
      const { deleteDraftInvoiceForOrder } = await import('@/lib/invoices')
      await deleteDraftInvoiceForOrder(orderId)
      console.log('🗑️ Draft invoice deleted for order:', orderId)

      // Create a note about the invoice generation
      await prisma.orderNote.create({
        data: {
          orderId,
          content: `Invoice generated from draft. New invoice ${newInvoice.invoiceId} has been created.`,
          type: 'SYSTEM_UPDATE',
          authorId: author_id || null,
          authorName: author_name || 'System',
          isInternal: true
        }
      })

      // Get the updated order with the new invoice
      updatedOrder = await prisma.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        include: {
          vehicle: true,
          user: true,
          quote: true,
          assignedCarrierQuote: true,
          invoices: {
            where: {
              deletedAt: null
            }
          }
        }
      })

      return NextResponse.json({
        success: true,
        order: updatedOrder,
        invoice: newInvoice,
        message: 'Invoice generated successfully from draft'
      })
    } else if (action === 'update_order') {
      if (!orderData) {
        return NextResponse.json(
          { error: 'Order data is required' },
          { status: 400 }
        )
      }
      
      // Get the current order data for comparison
      const currentOrder = await prisma.order.findFirst({
        where: {
          id: orderId,
          deletedAt: null
        },
        select: {
          customerPrice: true,
          carrierCost: true,
          margin: true,
          marginPercentage: true,
          estimatedPickupDate: true,
          estimatedDeliveryDate: true,
        }
      })

      if (!currentOrder) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        )
      }

      // Update order with new data
      const toDateOnly = (d: Date | string | null | undefined): string | null =>
        d ? new Date(d).toISOString().split('T')[0] : null

      await prisma.order.update({
        where: { id: orderId },
        data: {
          customerPrice: orderData.customerPrice ? parseFloat(orderData.customerPrice) : null,
          carrierCost: orderData.carrierCost ? parseFloat(orderData.carrierCost) : null,
          margin: orderData.margin ? parseFloat(orderData.margin) : null,
          marginPercentage: orderData.marginPercent ? parseFloat(orderData.marginPercent) : null,
          ...(orderData.actualPickupDate && { actualPickupDate: new Date(orderData.actualPickupDate) }),
          ...(orderData.actualDeliveryDate && { actualDeliveryDate: new Date(orderData.actualDeliveryDate) }),
          ...(orderData.pickupDate && !orderData.actualPickupDate && { estimatedPickupDate: new Date(orderData.pickupDate) }),
          ...(orderData.deliveryDate && !orderData.actualDeliveryDate && { estimatedDeliveryDate: new Date(orderData.deliveryDate) }),
        }
      })

      // Log estimated date changes for "original vs updated" display
      if (orderData.pickupDate && !orderData.actualPickupDate) {
        const oldVal = toDateOnly(currentOrder.estimatedPickupDate)
        const newVal = toDateOnly(orderData.pickupDate)
        if (oldVal !== newVal) {
          await createOrderNote({
            orderId,
            content: `Estimated pickup date ${oldVal ? `changed from ${oldVal} to ` : 'set to '}${newVal}.`,
            type: 'SYSTEM_UPDATE',
            authorId: author_id ?? undefined,
            authorName: author_name || 'Admin',
            activityType: 'estimated_pickup_update',
            oldValue: oldVal ?? undefined,
            newValue: newVal ?? undefined,
            isInternal: true
          })
        }
      }
      if (orderData.deliveryDate && !orderData.actualDeliveryDate) {
        const oldVal = toDateOnly(currentOrder.estimatedDeliveryDate)
        const newVal = toDateOnly(orderData.deliveryDate)
        if (oldVal !== newVal) {
          await createOrderNote({
            orderId,
            content: `Estimated delivery date ${oldVal ? `changed from ${oldVal} to ` : 'set to '}${newVal}.`,
            type: 'SYSTEM_UPDATE',
            authorId: author_id ?? undefined,
            authorName: author_name || 'Admin',
            activityType: 'estimated_delivery_update',
            oldValue: oldVal ?? undefined,
            newValue: newVal ?? undefined,
            isInternal: true
          })
        }
      }
      
      // Get the complete updated order with all relationships (same as GET endpoint)
      updatedOrder = await getOrderById(orderId)
      // Include fresh internalNotes so timeline "Original / Updated" delivery reflects the note we just created
      const notes = await getOrderNotes(orderId)
      updatedOrder = { ...updatedOrder, internalNotes: notes }

      // Create automatic internal note for order summary updates
      const changes = []
      
      if (orderData.customerPrice && Number(currentOrder.customerPrice) !== parseFloat(orderData.customerPrice)) {
        changes.push(`Customer Price: $${currentOrder.customerPrice || 'N/A'} → $${orderData.customerPrice}`)
      }
      
      if (orderData.carrierCost && Number(currentOrder.carrierCost) !== parseFloat(orderData.carrierCost)) {
        changes.push(`Carrier Cost: $${currentOrder.carrierCost || 'N/A'} → $${orderData.carrierCost}`)
      }
      
      if (orderData.margin && Number(currentOrder.margin) !== parseFloat(orderData.margin)) {
        changes.push(`Margin: $${currentOrder.margin || 'N/A'} → $${orderData.margin}`)
      }
      
      if (orderData.marginPercent && Number(currentOrder.marginPercentage) !== parseFloat(orderData.marginPercent)) {
        changes.push(`Margin %: ${currentOrder.marginPercentage || 'N/A'}% → ${orderData.marginPercent}%`)
      }
      
      if (orderData.pickupDate) {
        const newPickupDate = new Date(orderData.pickupDate).toLocaleDateString()
        const currentPickupDate = currentOrder.estimatedPickupDate ? new Date(currentOrder.estimatedPickupDate).toLocaleDateString() : 'N/A'
        if (newPickupDate !== currentPickupDate) {
          changes.push(`Pickup Date: ${currentPickupDate} → ${newPickupDate}`)
        }
      }
      
      if (orderData.deliveryDate) {
        const newDeliveryDate = new Date(orderData.deliveryDate).toLocaleDateString()
        const currentDeliveryDate = currentOrder.estimatedDeliveryDate ? new Date(currentOrder.estimatedDeliveryDate).toLocaleDateString() : 'N/A'
        if (newDeliveryDate !== currentDeliveryDate) {
          changes.push(`Delivery Date: ${currentDeliveryDate} → ${newDeliveryDate}`)
        }
      }

      // Only create a note if there were actual changes
      if (changes.length > 0) {
        const noteContent = `Order summary updated:\n${changes.join('\n')}`
        
        await prisma.orderNote.create({
          data: {
            orderId,
            content: noteContent,
            type: 'SYSTEM_UPDATE',
            authorId: author_id || null,
            authorName: author_name || 'System',
            isInternal: true
          }
        })
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }
    
    if (!updatedOrder) {
      return NextResponse.json(
        { error: 'Failed to update order or order not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: `Order ${action.replace('_', ' ')} successfully`
    })
  } catch (error) {
    console.error('Admin update order error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error('Error details:', {
      message: errorMessage,
      stack: errorStack
    })
    return NextResponse.json(
      { error: 'Internal server error', details: errorMessage },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const orderId = parseInt(id)
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      )
    }
    
    const { user } = await getAuth()
    const actorId = user?.id ? parseInt(String(user.id), 10) : undefined
    const deleted = await deleteOrder(orderId, actorId)
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete order or order not found/already deleted' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Order soft-deleted successfully'
    })
  } catch (error) {
    console.error('Admin delete order error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}