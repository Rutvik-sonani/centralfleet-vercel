import { NextRequest, NextResponse } from 'next/server'
import {
  updateQuoteStatus,
  updateQuotePricing,
  updateQuoteRoute,
  updateQuoteInstructions,
  updateQuoteFull,
  deleteQuote,
  assignQuoteVA,
  getAvailableVAUsers,
} from '@/lib/admin/quotes'
import { getQuoteById } from '@/lib/quotes'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    
    let quote
    
    // Check if id is a quote_id string (starts with QTE-) or numeric id
    if (id.startsWith('QTE-')) {
      const { getQuoteByQuoteId } = await import('@/lib/quotes')
      quote = await getQuoteByQuoteId(id)
    } else {
      const quoteId = parseInt(id)
      if (isNaN(quoteId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
      quote = await getQuoteById(quoteId)
    }
    
    // Calculate carrier cost from received quotes if not already set
    if (quote && (!quote.carrierCost || quote.carrierCost === 0)) {
      const { prisma } = await import('@/lib/prisma')
      
      // First try to get assigned primary carrier, then selected carrier, then fallback to cheapest received quote
      let selectedCarrierQuote = await prisma.carrierQuote.findFirst({
        where: {
          quoteId: quote.id,
          assignedToQuote: true,
          assignmentPriority: 1
        }
      })
      
      // If no assigned primary, try selected carrier quote
      if (!selectedCarrierQuote) {
        selectedCarrierQuote = await prisma.carrierQuote.findFirst({
          where: {
            quoteId: quote.id,
            selectedForCustomer: true
          }
        })
      }
      
      // If no selected quote, get the cheapest received quote
      if (!selectedCarrierQuote) {
        selectedCarrierQuote = await prisma.carrierQuote.findFirst({
          where: {
            quoteId: quote.id,
            OR: [
              { status: 'RECEIVED' },
              { status: 'SELECTED' }
            ]
          },
          orderBy: {
            carrierAmount: 'asc'
          }
        })
      }
      
      const cheapestCarrierQuote = selectedCarrierQuote
      
      if (cheapestCarrierQuote) {
        // Calculate carrier cost data - ensure numeric conversion
        const carrierCost = parseFloat(cheapestCarrierQuote.carrierAmount.toString())
        const carrierCostPerVehicle = quote.vehicles?.length > 1 
          ? Math.round(carrierCost / quote.vehicles.length)
          : carrierCost
        
        let margin = null
        let marginPercentage = null
        let profit = null
        
        if (quote.totalPrice) {
          profit = parseFloat(quote.totalPrice.toString()) - parseFloat(carrierCost.toString())
          margin = profit
          marginPercentage = (profit / parseFloat(quote.totalPrice.toString())) * 100
        }
        
        // Determine if carrier quote was manually selected or auto-selected
        const isManuallySelected = cheapestCarrierQuote.reviewedAt && cheapestCarrierQuote.reviewedByAdminId
        const isAutoSelected = !isManuallySelected && cheapestCarrierQuote.selectedForCustomer
        
        // Update the quote object with calculated values
        quote = {
          ...quote,
          carrierCost: carrierCost,
          carrierCostPerVehicle: carrierCostPerVehicle,
          selectedCarrierQuoteId: cheapestCarrierQuote.id,
          margin: margin,
          marginPercentage: marginPercentage,
          profit: profit,
          carrierSelectionMethod: cheapestCarrierQuote.assignedToQuote ? 'assigned' : (isManuallySelected ? 'manual' : (isAutoSelected ? 'auto' : 'system')),
          carrierSelectedBy: cheapestCarrierQuote.reviewedByAdminId ? {
            id: cheapestCarrierQuote.reviewedByAdminId,
            reviewedAt: cheapestCarrierQuote.reviewedAt
          } : null
        }
      }
    }
    
    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    const availableVaUsers = await getAvailableVAUsers()
    
    return NextResponse.json({
      success: true,
      quote,
      available_va_users: availableVaUsers,
    })
  } catch (error) {
    console.error('Admin get quote error:', error)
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
    
    let numericId: number
    
    // Check if id is a quote_id string (starts with QTE-) or numeric id
    if (id.startsWith('QTE-')) {
      // First, get the quote to find its numeric ID
      const { getQuoteByQuoteId } = await import('@/lib/quotes')
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericId = quote.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }

    const activeQuote = await prisma.quote.findFirst({
      where: {
        id: numericId,
        deletedAt: null
      },
      select: { id: true }
    })

    if (!activeQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }
    
    const data = await request.json()
    const { action, status, pricing, admin_notes, route, special_instructions, quote, vehicles, acceptanceData, rejectionData, notifyEmail, content, author_id, author_name, assigned_va_user_id } = data
    
    // Helper to write a system note for this quote
    const writeQuoteSystemNote = async (quoteIdNum: number, content: string, activityType?: string) => {
      try {
        await prisma.quoteNote.create({
          data: {
            quoteId: quoteIdNum,
            content,
            type: 'MANUAL',
            activityType: activityType || undefined,
            isInternal: true,
            authorName: 'System'
          }
        })
      } catch (e) {
        console.warn('Failed to write system note for quote:', e)
      }
    }

    // Capture original status for system note comparison
    const originalQuoteForNote = await prisma.quote.findFirst({
      where: {
        id: numericId,
        deletedAt: null
      },
      select: { status: true, id: true }
    }).catch(() => null)
    const originalStatus = (originalQuoteForNote?.status as unknown as string | undefined)?.toString().toLowerCase()

    let updatedQuote = null
    let message = 'Quote updated successfully'
    
    // Handle simple quote acceptance from client (no action specified)
    if (!action && status) {
      console.log('Admin route: Processing quote acceptance:', { id, numericId, status })
      
      const validStatuses = ['requested', 'sent', 'accepted', 'rejected', 'cancelled', 'quote_accepted', 'quote_rejected']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      try {
        // Handle custom quote statuses with metadata
        let processedStatus = status
        let processedAdminNotes = admin_notes || ''
        
        if (status === 'quote_accepted' && acceptanceData) {
          // Process acceptance data and convert to standard status
          processedStatus = 'accepted'
          const acceptanceMetadata = {
            type: 'acceptance',
            data: acceptanceData,
            processedAt: new Date().toISOString()
          }
          processedAdminNotes = `${processedAdminNotes}\n\nAcceptance Details: ${JSON.stringify(acceptanceMetadata, null, 2)}`.trim()
          message = 'Quote accepted successfully'
        } else if (status === 'quote_rejected' && rejectionData) {
          // Process rejection data and convert to standard status
          processedStatus = 'rejected'
          const rejectionMetadata = {
            type: 'rejection',
            data: rejectionData,
            processedAt: new Date().toISOString()
          }
          processedAdminNotes = `${processedAdminNotes}\n\nRejection Details: ${JSON.stringify(rejectionMetadata, null, 2)}`.trim()
          message = 'Quote rejected successfully'
        }
        
        // Store notifyEmail value BEFORE status change for quote acceptance / send flow
        if ((status === 'quote_accepted' && acceptanceData) || (status === 'sent' && typeof notifyEmail === 'boolean')) {
          const shouldNotifyEmail = status === 'quote_accepted' ? acceptanceData.notifyEmail : notifyEmail
          try {
            await prisma.quote.update({
              where: { id: numericId },
              data: { 
                emailNotificationSent: shouldNotifyEmail
              }
            })
            console.log(`[API /admin/quotes/[id]] Stored notifyEmail value for quote ${numericId}: ${shouldNotifyEmail}`)
          } catch (emailError) {
            console.error('[API /admin/quotes/[id]] Error storing notifyEmail value:', emailError)
          }
        }
        
        // Use the main quotes lib function which creates orders for accepted quotes
        const { updateQuoteStatus: mainUpdateQuoteStatus } = await import('@/lib/quotes')
        console.log('🔍 [API /admin/quotes/[id]] Calling updateQuoteStatus with:', { numericId, status: processedStatus, pricing })
        updatedQuote = await mainUpdateQuoteStatus(numericId, processedStatus, pricing)
        console.log('🔍 [API /admin/quotes/[id]] updateQuoteStatus returned:', { 
          success: !!updatedQuote, 
          id: updatedQuote?.id, 
          quoteId: updatedQuote?.quoteId, 
          status: updatedQuote?.status 
        })
        
        
        console.log('🔍 [API /admin/quotes/[id]] Final result:', updatedQuote ? 'success' : 'failed')
        
        // If we have processed metadata, update the admin notes
        if (processedAdminNotes && processedAdminNotes !== (admin_notes || '')) {
          try {
            await prisma.quote.update({
              where: { id: numericId },
              data: { internalNotes: processedAdminNotes }
            })
          } catch (notesError) {
            console.warn('Failed to update admin notes:', notesError)
          }
        }
      } catch (error) {
        console.error('Admin route: Error in updateQuoteStatus:', error)
        return NextResponse.json(
          { error: `Internal server error: ${error.message}` },
          { status: 500 }
        )
      }
      // Write system note if status changed
      try {
        const newStatus = (updatedQuote?.status as unknown as string | undefined)?.toString().toLowerCase()
        if (originalStatus && newStatus && originalStatus !== newStatus) {
          await prisma.quoteNote.create({
            data: {
              quoteId: numericId,
              content: `Status changed: ${originalStatus} -> ${newStatus}`,
              type: 'MANUAL',
              activityType: 'status_change',
              isInternal: true,
              authorName: 'System'
            }
          })
        }
      } catch (e) {
        console.warn('Failed to write status change note for quote:', e)
      }
    } else if (action === 'update_status') {
      if (!status) {
        return NextResponse.json(
          { error: 'Status is required' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['requested', 'sent', 'accepted', 'rejected', 'cancelled', 'quote_accepted', 'quote_rejected']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      updatedQuote = await updateQuoteStatus(numericId, status, admin_notes)
      message = 'Quote status updated successfully'
      // Write system note if status changed
      try {
        const newStatus = (updatedQuote?.status as unknown as string | undefined)?.toString().toLowerCase() || status.toLowerCase()
        if (originalStatus && newStatus && originalStatus !== newStatus) {
          await prisma.quoteNote.create({
            data: {
              quoteId: numericId,
              content: `Status changed: ${originalStatus} -> ${newStatus}`,
              type: 'MANUAL',
              activityType: 'status_change',
              isInternal: true,
              authorName: 'System'
            }
          })
        }
      } catch (e) {
        console.warn('Failed to write status change note for quote (update_status):', e)
      }
    } else if (action === 'update_pricing') {
      if (!pricing || (!pricing.price_per_vehicle && !pricing.total_price)) {
        return NextResponse.json(
          { error: 'At least one pricing field is required' },
          { status: 400 }
        )
      }
      
      // If status is also provided, update both pricing and status
      if (status) {
        const validStatuses = ['requested', 'sent', 'accepted', 'rejected', 'cancelled', 'sourcing_rates', 'ready_for_review', 'carrier_assigned']
        if (!validStatuses.includes(status)) {
          return NextResponse.json(
            { error: 'Invalid status' },
            { status: 400 }
          )
        }
        
        // Update both pricing and status in a single transaction
        // Only update transitDays when explicitly provided so we don't wipe out carrier-based values
        const pricingData: Parameters<typeof prisma.quote.update>[0]['data'] = {
          pricePerVehicle: pricing.price_per_vehicle,
          totalPrice: pricing.total_price,
          validUntil: pricing.valid_until ? new Date(pricing.valid_until) : null,
          status: status.toUpperCase() as any,
          updatedAt: new Date()
        }

        if (pricing.transit_days !== undefined) {
          pricingData.transitDays = pricing.transit_days || null
        }

        updatedQuote = await prisma.quote.update({
          where: { id: numericId },
          data: pricingData,
          include: {
            user: true,
            vehicles: true,
            // attachments: true
          }
        })
        
        // Transform the result to match expected format
        if (updatedQuote) {
          const { transformQuote } = await import('@/lib/quotes')
          const transformedQuote = transformQuote(updatedQuote)
          
          // Add customer information for backward compatibility
          transformedQuote.customer = {
            id: updatedQuote.user.id,
            first_name: updatedQuote.user.firstName,
            last_name: updatedQuote.user.lastName,
            email: updatedQuote.user.email,
            company: updatedQuote.user.company
          }
          
          updatedQuote = transformedQuote
        }
        
        message = 'Quote pricing and status updated successfully'
        // Write system note for pricing update and status change (if any)
        await writeQuoteSystemNote(numericId, 'Pricing updated', 'pricing_update')
        // Write system note if status changed
        try {
          const newStatus = (updatedQuote?.status as unknown as string | undefined)?.toString().toLowerCase() || status.toLowerCase()
          if (originalStatus && newStatus && originalStatus !== newStatus) {
            await writeQuoteSystemNote(numericId, `Status changed: ${originalStatus} -> ${newStatus}`, 'status_change')
          }
        } catch (e) {
          console.warn('Failed to write status change note for quote (update_pricing):', e)
        }
      } else {
        updatedQuote = await updateQuotePricing(numericId, pricing)
        await writeQuoteSystemNote(numericId, 'Pricing updated', 'pricing_update')
        message = 'Quote pricing updated successfully'
      }
    } else if (action === 'update_route') {
      if (!route) {
        return NextResponse.json(
          { error: 'Route information is required' },
          { status: 400 }
        )
      }
      
      console.log('Update route action triggered for quote:', numericId)
      console.log('Route data received:', route)
      
      // Handle both nested structure (from frontend) and flat structure (existing API)
      let routeData = route
      
      // If we have nested pickup/delivery structure, flatten it
      if (route.pickup || route.delivery) {
        // Extract current quote data to preserve existing fields
        const currentQuote = await prisma.quote.findFirst({
          where: {
            id: numericId,
            deletedAt: null
          }
        })
        
        if (!currentQuote) {
          return NextResponse.json(
            { error: 'Quote not found' },
            { status: 404 }
          )
        }
        
        routeData = {
          // Use existing values as fallback, update only provided fields
          pickup_address: route.pickup?.address || currentQuote.pickupAddress,
          pickup_city: route.pickup?.city !== undefined ? route.pickup.city : currentQuote.pickupCity,
          pickup_state: route.pickup?.state !== undefined ? route.pickup.state : currentQuote.pickupState,
          pickup_zip: route.pickup?.zip !== undefined ? route.pickup.zip : currentQuote.pickupZip,
          pickup_date: route.pickup?.date || currentQuote.pickupDate,
          pickup_contact_name: route.pickup?.contact || currentQuote.pickupContactName,
          pickup_contact_phone: route.pickup?.phone || currentQuote.pickupContactPhone,
          
          delivery_address: route.delivery?.address || currentQuote.deliveryAddress,
          delivery_city: route.delivery?.city !== undefined ? route.delivery.city : currentQuote.deliveryCity,
          delivery_state: route.delivery?.state !== undefined ? route.delivery.state : currentQuote.deliveryState,
          delivery_zip: route.delivery?.zip !== undefined ? route.delivery.zip : currentQuote.deliveryZip,
          delivery_date: route.delivery?.date || currentQuote.deliveryDate,
          delivery_contact_name: route.delivery?.contact || currentQuote.deliveryContactName,
          delivery_contact_phone: route.delivery?.phone || currentQuote.deliveryContactPhone
        }
      }
      
      // Validate that we have at least pickup and delivery addresses
      if (!routeData.pickup_address && !route.pickup?.address) {
        return NextResponse.json(
          { error: 'Pickup address is required' },
          { status: 400 }
        )
      }
      
      if (!routeData.delivery_address && !route.delivery?.address) {
        return NextResponse.json(
          { error: 'Delivery address is required' },
          { status: 400 }
        )
      }
      
      try {
        // Prepare update data - only include fields that are provided and not undefined
        const updateData: any = {
          updatedAt: new Date()
        }
        
        // Only update fields that are provided
        if (routeData.pickup_address !== undefined) {
          updateData.pickupAddress = routeData.pickup_address
        }
        if (routeData.pickup_date !== undefined && routeData.pickup_date !== null && routeData.pickup_date !== '') {
          // Only update if we have a valid date
          if (routeData.pickup_date !== 'TBD') {
            updateData.pickupDate = new Date(routeData.pickup_date)
          }
        }
        if (routeData.pickup_contact_name !== undefined) {
          updateData.pickupContactName = routeData.pickup_contact_name
        }
        if (routeData.pickup_contact_phone !== undefined) {
          updateData.pickupContactPhone = routeData.pickup_contact_phone
        }
        if (routeData.pickup_city !== undefined) {
          updateData.pickupCity = routeData.pickup_city
        }
        if (routeData.pickup_state !== undefined) {
          updateData.pickupState = routeData.pickup_state
        }
        if (routeData.pickup_zip !== undefined) {
          updateData.pickupZip = routeData.pickup_zip
        }
        
        if (routeData.delivery_address !== undefined) {
          updateData.deliveryAddress = routeData.delivery_address
        }
        if (routeData.delivery_date !== undefined && routeData.delivery_date !== null && routeData.delivery_date !== '') {
          // Only update if we have a valid date
          if (routeData.delivery_date !== 'TBD') {
            updateData.deliveryDate = new Date(routeData.delivery_date)
          }
        }
        if (routeData.delivery_contact_name !== undefined) {
          updateData.deliveryContactName = routeData.delivery_contact_name
        }
        if (routeData.delivery_contact_phone !== undefined) {
          updateData.deliveryContactPhone = routeData.delivery_contact_phone
        }
        if (routeData.delivery_city !== undefined) {
          updateData.deliveryCity = routeData.delivery_city
        }
        if (routeData.delivery_state !== undefined) {
          updateData.deliveryState = routeData.delivery_state
        }
        if (routeData.delivery_zip !== undefined) {
          updateData.deliveryZip = routeData.delivery_zip
        }
        
        // Update route information directly with Prisma
        updatedQuote = await prisma.quote.update({
          where: { id: numericId },
          data: updateData,
          include: {
            user: true,
            vehicles: true
          }
        })
        
        if (updatedQuote) {
          const { transformQuote } = await import('@/lib/quotes')
          const transformedQuote = transformQuote(updatedQuote)
          
          // Add customer information for backward compatibility
          transformedQuote.customer = {
            id: updatedQuote.user.id,
            first_name: updatedQuote.user.firstName,
            last_name: updatedQuote.user.lastName,
            email: updatedQuote.user.email,
            company: updatedQuote.user.company
          }
          
          updatedQuote = transformedQuote
        }
        
        message = 'Route information updated successfully'
        await writeQuoteSystemNote(numericId, 'Route information updated', 'route_update')
      } catch (routeUpdateError) {
        console.error('Route update error:', routeUpdateError)
        return NextResponse.json(
          { error: `Failed to update route: ${routeUpdateError.message}` },
          { status: 500 }
        )
      }
    } else if (action === 'add_note') {
      if (!content || !content.trim()) {
        return NextResponse.json(
          { error: 'Note content is required' },
          { status: 400 }
        )
      }

      // Create note directly with Prisma
      const note = await prisma.quoteNote.create({
        data: {
          quoteId: numericId,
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
    } else if (action === 'update_instructions') {
      updatedQuote = await updateQuoteInstructions(numericId, special_instructions || '')
      message = 'Special instructions updated successfully'
      await writeQuoteSystemNote(numericId, 'Special instructions updated', 'instructions_update')
    } else if (action === 'full_update') {
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote data is required' },
          { status: 400 }
        )
      }
      
      // Validate required fields
      const requiredFields = ['status', 'pickup_address', 'pickup_city', 'pickup_state', 'pickup_zip', 
                             'delivery_address', 'delivery_city', 'delivery_state', 'delivery_zip']
      
      for (const field of requiredFields) {
        if (!quote[field]) {
          return NextResponse.json(
            { error: `${field} is required` },
            { status: 400 }
          )
        }
      }
      
      const validStatuses = ['requested', 'sent', 'accepted', 'rejected', 'cancelled']
      if (!validStatuses.includes(quote.status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      updatedQuote = await updateQuoteFull(numericId, quote)
      message = 'Quote updated successfully'
      await writeQuoteSystemNote(numericId, 'Quote fully updated', 'full_update')
    } else if (action === 'update_vehicles') {
      console.log('Update vehicles action triggered for quote:', numericId)
      console.log('Vehicles data received:', vehicles)
      
      if (!vehicles || !Array.isArray(vehicles)) {
        console.error('Invalid vehicles data:', vehicles)
        return NextResponse.json(
          { error: 'Vehicles array is required' },
          { status: 400 }
        )
      }
      
      if (vehicles.length === 0) {
        console.error('No vehicles provided')
        return NextResponse.json(
          { error: 'At least one vehicle is required' },
          { status: 400 }
        )
      }
      
      try {
        const { updateQuoteVehicles } = await import('@/lib/admin/quotes')
        console.log('Calling updateQuoteVehicles...')
        updatedQuote = await updateQuoteVehicles(numericId, vehicles)
        console.log('Update result:', updatedQuote ? 'success' : 'failed')
        message = 'Vehicles updated successfully'
        await writeQuoteSystemNote(numericId, 'Vehicles updated', 'vehicles_update')
      } catch (vehicleUpdateError) {
        console.error('Vehicle update error:', vehicleUpdateError)
        return NextResponse.json(
          { error: `Failed to update vehicles: ${vehicleUpdateError.message}` },
          { status: 500 }
        )
      }
    } else if (action === 'assign_va') {
      const vaUserId =
        assigned_va_user_id === null || assigned_va_user_id === '' || assigned_va_user_id === undefined
          ? null
          : Number(assigned_va_user_id)

      if (vaUserId !== null && Number.isNaN(vaUserId)) {
        return NextResponse.json(
          { error: 'assigned_va_user_id must be a number or null' },
          { status: 400 }
        )
      }

      try {
        updatedQuote = await assignQuoteVA(numericId, vaUserId)
        message = vaUserId
          ? 'VA assigned successfully'
          : 'VA unassigned successfully'
      } catch (assignError: any) {
        return NextResponse.json(
          { error: assignError?.message || 'Failed to assign VA' },
          { status: 400 }
        )
      }
    } else if (action === 'update_vehicle') {
      console.log('Update single vehicle action triggered for quote:', numericId)
      console.log('Vehicle data received:', data.vehicle)
      
      if (!data.vehicle) {
        console.error('Invalid vehicle data:', data.vehicle)
        return NextResponse.json(
          { error: 'Vehicle data is required' },
          { status: 400 }
        )
      }
      
      // Validate required vehicle fields
      const vehicle = data.vehicle
      const requiredFields = ['year', 'make', 'model']
      
      for (const field of requiredFields) {
        if (!vehicle[field]) {
          return NextResponse.json(
            { error: `Vehicle ${field} is required` },
            { status: 400 }
          )
        }
      }
      await writeQuoteSystemNote(numericId, 'Vehicle updated', 'vehicle_update')
      
      try {
        // Update the vehicle using Prisma directly
        const vehicleId = vehicle.id
        
        if (!vehicleId) {
          return NextResponse.json(
            { error: 'Vehicle ID is required' },
            { status: 400 }
          )
        }
        
        // Update the vehicle
        await prisma.quoteVehicle.update({
          where: { id: parseInt(vehicleId) },
          data: {
            year: parseInt(vehicle.year),
            make: vehicle.make,
            model: vehicle.model,
            type: vehicle.type ?? '',
            vin: vehicle.vin || null,
            condition: vehicle.condition ? vehicle.condition.toUpperCase() : 'RUNNING',
            transportType: vehicle.transport_type ? vehicle.transport_type.toUpperCase() : 'OPEN'
          }
        })
        
        // Get the updated quote with vehicles
        updatedQuote = await prisma.quote.findFirst({
          where: {
            id: numericId,
            deletedAt: null
          },
          include: {
            user: true,
            vehicles: true
          }
        })
        
        if (updatedQuote) {
          const { transformQuote } = await import('@/lib/quotes')
          const transformedQuote = transformQuote(updatedQuote)
          
          // Add customer information for backward compatibility
          transformedQuote.customer = {
            id: updatedQuote.user.id,
            first_name: updatedQuote.user.firstName,
            last_name: updatedQuote.user.lastName,
            email: updatedQuote.user.email,
            company: updatedQuote.user.company
          }
          
          updatedQuote = transformedQuote
        }
        
        message = 'Vehicle updated successfully'
      } catch (vehicleUpdateError) {
        console.error('Vehicle update error:', vehicleUpdateError)
        return NextResponse.json(
          { error: `Failed to update vehicle: ${vehicleUpdateError.message}` },
          { status: 500 }
        )
      }
    } else if (action === 'add_vehicle') {
      console.log('Add vehicle action triggered for quote:', numericId)
      console.log('Vehicle data received:', data.vehicle)
      
      if (!data.vehicle) {
        console.error('Invalid vehicle data:', data.vehicle)
        return NextResponse.json(
          { error: 'Vehicle data is required' },
          { status: 400 }
        )
      }
      
      // Validate required vehicle fields
      const vehicle = data.vehicle
      const requiredFields = ['year', 'make', 'model']
      
      for (const field of requiredFields) {
        if (!vehicle[field]) {
          return NextResponse.json(
            { error: `Vehicle ${field} is required` },
            { status: 400 }
          )
        }
      }
      
      try {
        // Create a new vehicle for the quote
        await prisma.quoteVehicle.create({
          data: {
            quoteId: numericId,
            year: parseInt(vehicle.year),
            make: vehicle.make,
            model: vehicle.model,
            type: vehicle.type ?? '',
            vin: vehicle.vin || null,
            condition: vehicle.condition ? vehicle.condition.toUpperCase() : 'RUNNING',
            transportType: vehicle.transport_type ? vehicle.transport_type.toUpperCase() : 'OPEN'
          }
        })
        
        // Get the updated quote with all vehicles
        updatedQuote = await prisma.quote.findFirst({
          where: {
            id: numericId,
            deletedAt: null
          },
          include: {
            user: true,
            vehicles: true,
            quoteNotes: {
              orderBy: { createdAt: 'desc' }
            }
          }
        })
        
        if (updatedQuote) {
          const { transformQuote } = await import('@/lib/quotes')
          const transformedQuote = transformQuote(updatedQuote)
          
          // Add customer information for backward compatibility
          transformedQuote.customer = {
            id: updatedQuote.user.id,
            first_name: updatedQuote.user.firstName,
            last_name: updatedQuote.user.lastName,
            email: updatedQuote.user.email,
            company: updatedQuote.user.company
          }
          
          updatedQuote = transformedQuote
        }
        
        message = 'Vehicle added successfully'
      } catch (vehicleAddError) {
        console.error('Vehicle add error:', vehicleAddError)
        return NextResponse.json(
          { error: `Failed to add vehicle: ${vehicleAddError.message}` },
          { status: 500 }
        )
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }
    
    if (!updatedQuote) {
      return NextResponse.json(
        { error: 'Failed to update quote or quote not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      quote: updatedQuote,
      message: message
    })
  } catch (error) {
    console.error('Admin update quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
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
    
    let numericId: number
    
    // Check if id is a quote_id string (starts with QTE-) or numeric id
    if (id.startsWith('QTE-')) {
      // First, get the quote to find its numeric ID
      const { getQuoteByQuoteId } = await import('@/lib/quotes')
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericId = quote.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }
    
    const { user } = await getAuth()
    const actorId = user?.id ? parseInt(String(user.id), 10) : undefined
    const deleted = await deleteQuote(numericId, actorId)
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete quote or quote not found/already deleted' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Quote soft-deleted successfully'
    })
  } catch (error) {
    console.error('Admin delete quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}