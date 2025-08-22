/**
 * Comprehensive Quote Expiration Logic System
 * Handles expiration calculations, status transitions, and visual indicators
 * for both admin and customer sides
 */

export interface QuoteExpirationStatus {
  isExpired: boolean
  isUrgent: boolean
  timeLeft: string
  urgencyLevel: 'expired' | 'critical' | 'urgent' | 'normal'
  statusBadge: {
    variant: 'destructive' | 'secondary' | 'outline' | 'default'
    text: string
  }
  shouldAutoTransition: boolean
}

export interface QuoteWithExpiration {
  id: string
  status: string
  validUntil?: string | Date | null
  createdAt?: string | Date
}

/**
 * Calculate time remaining until quote expiration
 */
export function calculateTimeLeft(validUntil: string | Date | null | undefined): string {
  if (!validUntil) return 'No expiry set'
  
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  
  if (diff <= 0) return 'Expired'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  
  if (days > 1) return `${days} days left`
  if (days === 1) return `1 day left`
  if (hours > 1) return `${hours} hours left`
  if (hours === 1) return `1 hour left`
  if (minutes > 1) return `${minutes} minutes left`
  if (minutes === 1) return `1 minute left`
  return 'Less than 1 minute'
}

/**
 * Check if quote is considered urgent (within threshold)
 */
export function isUrgent(validUntil: string | Date | null | undefined, urgentThresholdHours: number = 24): boolean {
  if (!validUntil) return false
  
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  const hoursLeft = diff / (1000 * 60 * 60)
  
  return hoursLeft > 0 && hoursLeft <= urgentThresholdHours
}

/**
 * Check if quote has expired
 */
export function isExpired(validUntil: string | Date | null | undefined): boolean {
  if (!validUntil) return false
  
  const now = new Date()
  const expiry = new Date(validUntil)
  return expiry.getTime() <= now.getTime()
}

/**
 * Check if quote is critically urgent (within 6 hours)
 */
export function isCritical(validUntil: string | Date | null | undefined): boolean {
  if (!validUntil) return false
  
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  const hoursLeft = diff / (1000 * 60 * 60)
  
  return hoursLeft > 0 && hoursLeft <= 6
}

/**
 * Get comprehensive expiration status for a quote
 */
export function getQuoteExpirationStatus(
  validUntil: string | Date | null | undefined,
  currentStatus?: string,
  options: {
    urgentThresholdHours?: number
    criticalThresholdHours?: number
  } = {}
): QuoteExpirationStatus {
  const { urgentThresholdHours = 24, criticalThresholdHours = 6 } = options

  // Final statuses that should not show expiration logic
  const finalStatuses = [
    'accepted', 'quote_accepted', 'confirmed',
    'rejected', 'quote_rejected', 'declined',
    'cancelled', 'completed', 'delivered'
  ]

  const statusLower = currentStatus?.toLowerCase() || ''
  const isFinalStatus = finalStatuses.includes(statusLower)

  // For final statuses, return normal status without expiration concerns
  if (isFinalStatus) {
    return {
      isExpired: false,
      isUrgent: false,
      timeLeft: 'Quote finalized',
      urgencyLevel: 'normal',
      statusBadge: {
        variant: 'default',
        text: currentStatus || 'Finalized'
      },
      shouldAutoTransition: false
    }
  }

  if (!validUntil) {
    return {
      isExpired: false,
      isUrgent: false,
      timeLeft: 'No expiry set',
      urgencyLevel: 'normal',
      statusBadge: {
        variant: 'outline',
        text: 'No Expiry'
      },
      shouldAutoTransition: false
    }
  }

  const expired = isExpired(validUntil)
  const critical = isCritical(validUntil)
  const urgent = isUrgent(validUntil, urgentThresholdHours)
  const timeLeft = calculateTimeLeft(validUntil)

  // Determine urgency level
  let urgencyLevel: QuoteExpirationStatus['urgencyLevel'] = 'normal'
  if (expired) urgencyLevel = 'expired'
  else if (critical) urgencyLevel = 'critical'
  else if (urgent) urgencyLevel = 'urgent'

  // Determine status badge
  let statusBadge: QuoteExpirationStatus['statusBadge']
  if (expired) {
    statusBadge = { variant: 'destructive', text: 'EXPIRED' }
  } else if (critical) {
    statusBadge = { variant: 'destructive', text: 'CRITICAL' }
  } else if (urgent) {
    statusBadge = { variant: 'secondary', text: 'URGENT' }
  } else {
    statusBadge = { variant: 'default', text: 'ACTIVE' }
  }

  // Only allow auto-transition for non-final statuses
  const transitionableStatuses = [
    'pending', 'requested', 'quote_requested',
    'sent', 'quote_sent', 'viewed', 'sourcing_rates', 'ready_for_review'
  ]
  
  const shouldAutoTransition = expired && 
    currentStatus && 
    transitionableStatuses.includes(statusLower)

  return {
    isExpired: expired,
    isUrgent: urgent || critical,
    timeLeft,
    urgencyLevel,
    statusBadge,
    shouldAutoTransition
  }
}

/**
 * Filter quotes by expiration status
 */
export function filterQuotesByExpiration<T extends QuoteWithExpiration>(
  quotes: T[],
  filter: 'all' | 'expired' | 'urgent' | 'active'
): T[] {
  switch (filter) {
    case 'expired':
      return quotes.filter(quote => isExpired(quote.validUntil))
    case 'urgent':
      return quotes.filter(quote => 
        isUrgent(quote.validUntil) || isCritical(quote.validUntil)
      )
    case 'active':
      return quotes.filter(quote => 
        quote.validUntil && !isExpired(quote.validUntil)
      )
    default:
      return quotes
  }
}

/**
 * Sort quotes by expiration urgency (most urgent first)
 */
export function sortQuotesByExpiration<T extends QuoteWithExpiration>(
  quotes: T[]
): T[] {
  return [...quotes].sort((a, b) => {
    const aStatus = getQuoteExpirationStatus(a.validUntil, a.status)
    const bStatus = getQuoteExpirationStatus(b.validUntil, b.status)
    
    // Priority order: expired > critical > urgent > normal
    const urgencyOrder = { expired: 0, critical: 1, urgent: 2, normal: 3 }
    
    const aOrder = urgencyOrder[aStatus.urgencyLevel]
    const bOrder = urgencyOrder[bStatus.urgencyLevel]
    
    if (aOrder !== bOrder) {
      return aOrder - bOrder
    }
    
    // If same urgency level, sort by time remaining (closest expiry first)
    if (a.validUntil && b.validUntil) {
      return new Date(a.validUntil).getTime() - new Date(b.validUntil).getTime()
    }
    
    // Fallback to creation date
    if (a.createdAt && b.createdAt) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    }
    
    return 0
  })
}

/**
 * Get quotes requiring status transitions due to expiration
 */
export function getQuotesRequiringTransition<T extends QuoteWithExpiration>(
  quotes: T[]
): T[] {
  return quotes.filter(quote => {
    const status = getQuoteExpirationStatus(quote.validUntil, quote.status)
    return status.shouldAutoTransition
  })
}

/**
 * Get expiration summary statistics
 */
export function getExpirationStatistics<T extends QuoteWithExpiration>(
  quotes: T[]
): {
  total: number
  expired: number
  critical: number
  urgent: number
  active: number
  noExpiry: number
} {
  const stats = {
    total: quotes.length,
    expired: 0,
    critical: 0,
    urgent: 0,
    active: 0,
    noExpiry: 0
  }

  quotes.forEach(quote => {
    if (!quote.validUntil) {
      stats.noExpiry++
      return
    }

    const status = getQuoteExpirationStatus(quote.validUntil, quote.status)
    
    switch (status.urgencyLevel) {
      case 'expired':
        stats.expired++
        break
      case 'critical':
        stats.critical++
        break
      case 'urgent':
        stats.urgent++
        break
      default:
        stats.active++
        break
    }
  })

  return stats
}

/**
 * Format expiration date for display
 */
export function formatExpirationDate(validUntil: string | Date | null | undefined): string {
  if (!validUntil) return 'No expiry set'
  
  try {
    return new Date(validUntil).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return 'Invalid date'
  }
}

/**
 * Get next recommended action based on expiration status
 */
export function getRecommendedAction(
  status: QuoteExpirationStatus,
  currentQuoteStatus?: string
): {
  action: string
  priority: 'high' | 'medium' | 'low'
  description: string
} {
  const quoteStatus = currentQuoteStatus?.toLowerCase()

  if (status.isExpired) {
    if (['pending', 'sent'].includes(quoteStatus || '')) {
      return {
        action: 'extend_or_archive',
        priority: 'high',
        description: 'Quote has expired. Extend validity or archive the quote.'
      }
    }
    return {
      action: 'archive',
      priority: 'medium',
      description: 'Expired quote should be archived.'
    }
  }

  if (status.urgencyLevel === 'critical') {
    return {
      action: 'follow_up_urgent',
      priority: 'high',
      description: 'Quote expires in less than 6 hours. Urgent follow-up needed.'
    }
  }

  if (status.urgencyLevel === 'urgent') {
    return {
      action: 'follow_up',
      priority: 'medium',
      description: 'Quote expires soon. Consider following up with customer.'
    }
  }

  return {
    action: 'monitor',
    priority: 'low',
    description: 'Quote is active. Continue monitoring expiration.'
  }
}