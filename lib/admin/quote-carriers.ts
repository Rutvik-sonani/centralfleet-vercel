import { prisma } from '@/lib/prisma'
import { getAllCarriers } from './carriers'

export interface CarrierSelectionFilters {
  status?: string
  equipment_type?: string
  coverage_area?: string
  performance_level?: 'high' | 'medium' | 'low'
  preferred_only?: boolean
  verified_only?: boolean
  max_response_time?: number
  min_rating?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  limit?: number
}

export interface QuoteCarrierRequest {
  quoteId: number
  carrierIds: string[]
  message?: string
  deadline?: Date
}

export interface CarrierMatchCriteria {
  routeMatch: boolean
  equipmentMatch: boolean
  coverageMatch: boolean
  capacityAvailable: boolean
  insuranceValid: boolean
  performanceScore: number
  matchScore: number
}

// Get available carriers for a specific quote
export async function getAvailableCarriersForQuote(
  quoteId: number,
  filters: CarrierSelectionFilters = {}
): Promise<{
  carriers: any[]
  quote: any
  matchCriteria: Record<string, CarrierMatchCriteria>
}> {
  try {
    // Get the quote details first
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: {
        vehicles: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            company: true
          }
        }
      }
    })
    
    if (!quote) {
      throw new Error('Quote not found')
    }
    
    // Determine equipment types needed based on vehicles
    const neededEquipmentTypes = quote.vehicles.map(v => {
      // Map vehicle transport type to equipment type
      switch (v.transportType) {
        case 'OPEN':
          return 'Open Trailer'
        case 'ENCLOSED':
          return 'Enclosed Trailer'
        default:
          return 'Open Trailer'
      }
    })
    
    // Determine coverage area needed
    const neededCoverageAreas = [
      quote.pickupState,
      quote.deliveryState
    ].filter(Boolean)
    
    // Build carrier filters based on quote requirements
    const carrierFilters = {
      status: filters.status || 'active',
      preferred: filters.preferred_only,
      verified: filters.verified_only,
      sort_by: filters.sort_by || 'rating',
      sort_order: filters.sort_order || 'desc',
      limit: filters.limit || 50
    }
    
    // Apply performance level filter
    if (filters.performance_level) {
      carrierFilters.performance_level = filters.performance_level
    }
    
    // Get all carriers with basic filtering
    const { carriers: allCarriers } = await getAllCarriers(carrierFilters)
    
    // Filter and score carriers based on quote requirements
    const matchedCarriers: any[] = []
    const matchCriteria: Record<string, CarrierMatchCriteria> = {}
    
    for (const carrier of allCarriers) {
      // Check route/coverage match
      const coverageMatch = neededCoverageAreas.some(area => 
        carrier.coverage_areas.some((ca: string) => 
          ca.toLowerCase().includes(area.toLowerCase()) || 
          area.toLowerCase().includes(ca.toLowerCase())
        )
      )
      
      // Check equipment match
      const equipmentMatch = neededEquipmentTypes.some(equipment => 
        carrier.equipment_types.some((et: string) => 
          et.toLowerCase().includes(equipment.toLowerCase()) ||
          equipment.toLowerCase().includes(et.toLowerCase())
        )
      )
      
      // Check capacity availability
      const capacityAvailable = carrier.available_capacity >= quote.vehicles.length
      
      // Check insurance validity
      const insuranceValid = new Date(carrier.insurance.expiry) > new Date()
      
      // Check rating requirement
      const ratingMatch = !filters.min_rating || carrier.rating >= filters.min_rating
      
      // Check response time requirement  
      const responseTimeMatch = !filters.max_response_time || 
        carrier.avg_response_time <= filters.max_response_time
      
      // Calculate match score (0-100)
      let matchScore = 0
      if (coverageMatch) matchScore += 30
      if (equipmentMatch) matchScore += 25
      if (capacityAvailable) matchScore += 20
      if (insuranceValid) matchScore += 10
      if (carrier.preferred) matchScore += 10
      if (carrier.verified) matchScore += 5
      
      // Store match criteria
      matchCriteria[carrier.id] = {
        routeMatch: coverageMatch,
        equipmentMatch,
        coverageMatch,
        capacityAvailable,
        insuranceValid,
        performanceScore: carrier.performance_score,
        matchScore
      }
      
      // Only include carriers that meet minimum requirements
      if (coverageMatch && equipmentMatch && capacityAvailable && 
          insuranceValid && ratingMatch && responseTimeMatch) {
        
        // Add match score to carrier data
        matchedCarriers.push({
          ...carrier,
          matchScore,
          estimatedResponseTime: carrier.avg_response_time,
          recommendationReason: generateRecommendationReason(matchCriteria[carrier.id], carrier)
        })
      }
    }
    
    // Sort by match score (highest first) unless other sort specified
    if (!filters.sort_by || filters.sort_by === 'match_score') {
      matchedCarriers.sort((a, b) => b.matchScore - a.matchScore)
    }
    
    return {
      carriers: matchedCarriers,
      quote: {
        id: quote.id,
        quoteId: quote.quoteId,
        customerName: `${quote.user.firstName} ${quote.user.lastName}`,
        customerCompany: quote.user.company,
        route: `${quote.pickupCity}, ${quote.pickupState} → ${quote.deliveryCity}, ${quote.deliveryState}`,
        vehicleCount: quote.vehicles.length,
        neededEquipmentTypes,
        neededCoverageAreas,
        pickupDate: quote.pickupDate,
        deliveryDate: quote.deliveryDate
      },
      matchCriteria
    }
  } catch (error) {
    console.error('Error getting available carriers for quote:', error)
    throw error
  }
}

// Request quotes from multiple carriers
export async function requestQuoteFromCarriers(
  request: QuoteCarrierRequest
): Promise<{
  sentCount: number
  failedCount: number
  requestIds: string[]
  errors: string[]
}> {
  try {
    const { quoteId, carrierIds, message, deadline } = request
    
    // Verify quote exists
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: {
        vehicles: true,
        user: true
      }
    })
    
    if (!quote) {
      throw new Error('Quote not found')
    }
    
    // Verify carriers exist
    const carriers = await prisma.carrier.findMany({
      where: {
        id: { in: carrierIds },
        status: 'ACTIVE'
      }
    })
    
    const foundCarrierIds = carriers.map(c => c.id)
    const missingCarrierIds = carrierIds.filter(id => !foundCarrierIds.includes(id))
    
    let sentCount = 0
    let failedCount = 0
    const requestIds: string[] = []
    const errors: string[] = []
    
    // Process each carrier
    for (const carrier of carriers) {
      try {
        // Create a proper CarrierQuoteRequest record in the database
        const requestId = `CQR-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${quote.id.toString().padStart(4, '0')}-${carrier.id.slice(-3)}`
        
        // Check if request already exists to avoid duplicates
        const existingRequest = await prisma.carrierQuoteRequest.findFirst({
          where: {
            quoteId: quote.id,
            carrierId: carrier.id
          }
        })
        
        if (!existingRequest) {
          // Create CarrierQuoteRequest record with proper sentAt timestamp
          await prisma.carrierQuoteRequest.create({
            data: {
              quoteId: quote.id,
              carrierId: carrier.id,
              requestId: requestId,
              status: 'SENT',
              priority: 'NORMAL',
              requestMessage: message || `Quote request for ${quote.vehicles.length} vehicle(s)`,
              requestDeadline: deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days default
              sentByAdminId: 1, // Default admin user
              sentAt: new Date(), // This is the actual time when quote was sent to carrier
              emailStatus: 'PENDING'
            }
          })
          
          console.log('CarrierQuoteRequest created:', requestId)
        } else {
          console.log('CarrierQuoteRequest already exists for quote', quote.id, 'and carrier', carrier.id)
        }
        
        requestIds.push(requestId)
        sentCount++
        
        // Update quote status to 'sent' if first carrier
        if (sentCount === 1) {
          await prisma.quote.update({
            where: { id: quoteId },
            data: {
              status: 'SENT',
              sentAt: new Date()
            }
          })
        }
        
      } catch (error) {
        console.error(`Failed to send quote request to carrier ${carrier.id}:`, error)
        errors.push(`Failed to send to ${carrier.name}: ${error.message}`)
        failedCount++
      }
    }
    
    // Add errors for missing carriers
    for (const missingId of missingCarrierIds) {
      errors.push(`Carrier not found or inactive: ${missingId}`)
      failedCount++
    }
    
    return {
      sentCount,
      failedCount,
      requestIds,
      errors
    }
  } catch (error) {
    console.error('Error requesting quotes from carriers:', error)
    throw error
  }
}

// Generate recommendation reason based on match criteria
function generateRecommendationReason(criteria: CarrierMatchCriteria, carrier: any): string {
  const reasons: string[] = []
  
  if (criteria.matchScore >= 90) {
    reasons.push('Excellent match')
  } else if (criteria.matchScore >= 75) {
    reasons.push('Good match')
  } else if (criteria.matchScore >= 60) {
    reasons.push('Fair match')
  }
  
  if (carrier.preferred) {
    reasons.push('Preferred carrier')
  }
  
  if (carrier.verified) {
    reasons.push('Verified carrier')
  }
  
  if (carrier.rating >= 4.5) {
    reasons.push('High rating')
  }
  
  if (carrier.on_time_rate >= 95) {
    reasons.push('Excellent on-time rate')
  }
  
  if (criteria.equipmentMatch && criteria.coverageMatch) {
    reasons.push('Perfect route & equipment match')
  } else if (criteria.equipmentMatch) {
    reasons.push('Equipment match')
  } else if (criteria.coverageMatch) {
    reasons.push('Route match')
  }
  
  return reasons.length > 0 ? reasons.join(', ') : 'Basic requirements met'
}