/**
 * Quote Expiration Backend Services
 * Handles automatic status transitions and background jobs for expired quotes
 */

import { prisma } from '@/lib/prisma'
import { getQuoteExpirationStatus, getQuotesRequiringTransition } from '@/lib/utils/quote-expiration'

export interface QuoteExpirationResult {
  processed: number
  updated: number
  errors: string[]
}

/**
 * Process expired quotes and update their status
 */
export async function processExpiredQuotes(): Promise<QuoteExpirationResult> {
  const result: QuoteExpirationResult = {
    processed: 0,
    updated: 0,
    errors: []
  }

  try {
    // Get all quotes that have validUntil dates and are NOT in final status
    // Exclude final statuses that should not be subject to expiration processing
    const finalStatuses = ['accepted', 'quote_accepted', 'confirmed', 'rejected', 'quote_rejected', 'declined', 'cancelled', 'completed', 'delivered', 'expired']
    
    const quotes = await prisma.quote.findMany({
      where: {
        validUntil: {
          not: null
        },
        status: {
          notIn: finalStatuses
        }
      },
      select: {
        id: true,
        quoteId: true,
        status: true,
        validUntil: true,
        userId: true,
        updatedAt: true
      }
    })

    result.processed = quotes.length

    if (quotes.length === 0) {
      return result
    }

    // Filter quotes that require transition
    const quotesToUpdate = quotes.filter(quote => {
      const expirationStatus = getQuoteExpirationStatus(quote.validUntil, quote.status)
      return expirationStatus.shouldAutoTransition
    })

    // Update expired quotes in batches
    for (const quote of quotesToUpdate) {
      try {
        await prisma.quote.update({
          where: { id: quote.id },
          data: {
            status: 'expired',
            updatedAt: new Date()
          }
        })

        // Log the status transition
        await prisma.quoteTimeline.create({
          data: {
            quoteId: quote.id,
            status: 'expired',
            message: 'Quote automatically expired due to validUntil date',
            createdBy: 'system',
            createdAt: new Date()
          }
        }).catch(() => {
          // Timeline table might not exist, skip logging
        })

        result.updated++
      } catch (error) {
        result.errors.push(`Failed to update quote ${quote.quoteId}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    console.log(`Quote expiration service: Processed ${result.processed} quotes, updated ${result.updated} expired quotes`)

  } catch (error) {
    result.errors.push(`Failed to process quotes: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }

  return result
}

/**
 * Get expiration statistics for dashboard
 */
export async function getExpirationStatistics() {
  try {
    // Exclude all final statuses from expiration statistics
    const finalStatuses = ['accepted', 'quote_accepted', 'confirmed', 'rejected', 'quote_rejected', 'declined', 'cancelled', 'completed', 'delivered', 'expired']
    
    const quotes = await prisma.quote.findMany({
      where: {
        validUntil: {
          not: null
        },
        status: {
          notIn: finalStatuses
        }
      },
      select: {
        id: true,
        status: true,
        validUntil: true
      }
    })

    let expired = 0
    let urgent = 0
    let critical = 0
    let active = 0

    quotes.forEach(quote => {
      const expirationStatus = getQuoteExpirationStatus(quote.validUntil, quote.status)
      
      switch (expirationStatus.urgencyLevel) {
        case 'expired':
          expired++
          break
        case 'critical':
          critical++
          break
        case 'urgent':
          urgent++
          break
        default:
          active++
          break
      }
    })

    return {
      total: quotes.length,
      expired,
      critical,
      urgent,
      active,
      needsAttention: expired + critical + urgent
    }
  } catch (error) {
    console.error('Failed to get expiration statistics:', error)
    return {
      total: 0,
      expired: 0,
      critical: 0,
      urgent: 0,
      active: 0,
      needsAttention: 0
    }
  }
}

/**
 * Extend quote validity period
 */
export async function extendQuoteValidity(
  quoteId: number, 
  newValidUntil: Date, 
  extendedBy: string,
  reason?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      select: { id: true, quoteId: true, validUntil: true, status: true }
    })

    if (!quote) {
      return { success: false, message: 'Quote not found' }
    }

    await prisma.quote.update({
      where: { id: quoteId },
      data: {
        validUntil: newValidUntil,
        updatedAt: new Date()
      }
    })

    // Log the extension
    await prisma.quoteTimeline.create({
      data: {
        quoteId: quote.id,
        status: quote.status,
        message: `Quote validity extended to ${newValidUntil.toLocaleDateString()}${reason ? ` - Reason: ${reason}` : ''}`,
        createdBy: extendedBy,
        createdAt: new Date()
      }
    }).catch(() => {
      // Timeline table might not exist, skip logging
    })

    return { 
      success: true, 
      message: `Quote ${quote.quoteId} validity extended to ${newValidUntil.toLocaleDateString()}` 
    }
  } catch (error) {
    return { 
      success: false, 
      message: `Failed to extend quote validity: ${error instanceof Error ? error.message : 'Unknown error'}` 
    }
  }
}

/**
 * Get quotes requiring attention (expired or expiring soon)
 */
export async function getQuotesRequiringAttention(limit: number = 50) {
  try {
    // Exclude all final statuses from attention list
    const finalStatuses = ['accepted', 'quote_accepted', 'confirmed', 'rejected', 'quote_rejected', 'declined', 'cancelled', 'completed', 'delivered', 'expired']
    
    const quotes = await prisma.quote.findMany({
      where: {
        validUntil: {
          not: null
        },
        status: {
          notIn: finalStatuses
        }
      },
      select: {
        id: true,
        quoteId: true,
        status: true,
        validUntil: true,
        totalPrice: true,
        userId: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true,
            email: true
          }
        },
        vehicles: {
          select: {
            year: true,
            make: true,
            model: true
          }
        }
      },
      take: limit,
      orderBy: { validUntil: 'asc' }
    })

    const quotesWithExpiration = quotes.map(quote => ({
      ...quote,
      expirationStatus: getQuoteExpirationStatus(quote.validUntil, quote.status)
    })).filter(quote => 
      quote.expirationStatus.isExpired || quote.expirationStatus.isUrgent
    )

    // Sort by urgency (expired first, then critical, then urgent)
    quotesWithExpiration.sort((a, b) => {
      const urgencyOrder = { expired: 0, critical: 1, urgent: 2, normal: 3 }
      return urgencyOrder[a.expirationStatus.urgencyLevel] - urgencyOrder[b.expirationStatus.urgencyLevel]
    })

    return quotesWithExpiration
  } catch (error) {
    console.error('Failed to get quotes requiring attention:', error)
    return []
  }
}

/**
 * Background job scheduler - call this from a cron job or scheduled task
 */
export async function scheduleQuoteExpirationJobs() {
  console.log('Starting quote expiration background jobs...')
  
  const result = await processExpiredQuotes()
  
  console.log('Quote expiration jobs completed:', {
    processed: result.processed,
    updated: result.updated,
    errors: result.errors.length
  })

  if (result.errors.length > 0) {
    console.error('Quote expiration errors:', result.errors)
  }

  return result
}