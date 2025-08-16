/**
 * Standardized Date and Time Formatting Utilities
 * This module provides consistent date/time formatting across the application
 */

export interface DateTimeFormatOptions {
  includeTime?: boolean
  includeSeconds?: boolean
  use24Hour?: boolean
  includeTimezone?: boolean
  relative?: boolean
}

/**
 * Standard date format: YYYY-MM-DD HH:MM AM/PM
 * This is the primary format used throughout the application
 */
export function formatDateTime(
  date: string | Date | null | undefined,
  options: DateTimeFormatOptions = {}
): string {
  if (!date) return ''
  
  try {
    // Handle string dates that might not include time
    const dateObj = typeof date === 'string' 
      ? (date.includes('T') ? new Date(date) : new Date(date + 'T12:00:00'))
      : new Date(date)
    
    if (isNaN(dateObj.getTime())) {
      return typeof date === 'string' ? date : ''
    }
    
    const {
      includeTime = true,
      includeSeconds = false,
      use24Hour = false,
      includeTimezone = false,
      relative = false
    } = options
    
    // For relative formatting (like "2 hours ago")
    if (relative) {
      return formatRelativeTime(dateObj)
    }
    
    // Format date part: YYYY-MM-DD
    const year = dateObj.getFullYear()
    const month = String(dateObj.getMonth() + 1).padStart(2, '0')
    const day = String(dateObj.getDate()).padStart(2, '0')
    const datePart = `${year}-${month}-${day}`
    
    if (!includeTime) {
      return datePart
    }
    
    // Format time part
    const hours = dateObj.getHours()
    const minutes = String(dateObj.getMinutes()).padStart(2, '0')
    const seconds = String(dateObj.getSeconds()).padStart(2, '0')
    
    let timePart: string
    
    if (use24Hour) {
      const hours24 = String(hours).padStart(2, '0')
      timePart = includeSeconds ? `${hours24}:${minutes}:${seconds}` : `${hours24}:${minutes}`
    } else {
      const period = hours >= 12 ? 'PM' : 'AM'
      const displayHours = hours % 12 || 12
      timePart = includeSeconds 
        ? `${displayHours}:${minutes}:${seconds} ${period}`
        : `${displayHours}:${minutes} ${period}`
    }
    
    let result = `${datePart} ${timePart}`
    
    if (includeTimezone) {
      const timezone = dateObj.toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ').pop()
      result += ` ${timezone}`
    }
    
    return result
  } catch (error) {
    console.warn('Date formatting error:', error)
    return typeof date === 'string' ? date : ''
  }
}

/**
 * Format date only (no time): YYYY-MM-DD
 */
export function formatDate(date: string | Date | null | undefined): string {
  return formatDateTime(date, { includeTime: false })
}

/**
 * Format time only: HH:MM AM/PM
 */
export function formatTime(
  date: string | Date | null | undefined,
  use24Hour: boolean = false
): string {
  if (!date) return ''
  
  try {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return ''
    
    const hours = dateObj.getHours()
    const minutes = String(dateObj.getMinutes()).padStart(2, '0')
    
    if (use24Hour) {
      return `${String(hours).padStart(2, '0')}:${minutes}`
    } else {
      const period = hours >= 12 ? 'PM' : 'AM'
      const displayHours = hours % 12 || 12
      return `${displayHours}:${minutes} ${period}`
    }
  } catch (error) {
    console.warn('Time formatting error:', error)
    return ''
  }
}

/**
 * Format relative time (e.g., "2 hours ago", "3 days ago")
 */
export function formatRelativeTime(date: string | Date): string {
  try {
    const dateObj = new Date(date)
    const now = new Date()
    const diffInMs = now.getTime() - dateObj.getTime()
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
    
    if (diffInMinutes < 1) {
      return 'Just now'
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`
    } else if (diffInDays < 30) {
      return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`
    } else {
      // For dates older than 30 days, show the actual date
      return formatDateTime(dateObj, { includeTime: false })
    }
  } catch (error) {
    console.warn('Relative time formatting error:', error)
    return ''
  }
}

/**
 * Format for display in tables and lists
 */
export function formatDisplayDate(date: string | Date | null | undefined): string {
  return formatDateTime(date, { includeTime: true, use24Hour: false })
}

/**
 * Format for timeline entries
 */
export function formatTimelineDate(date: string | Date | null | undefined): string {
  if (!date) return ''
  
  try {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return ''
    
    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  } catch (error) {
    console.warn('Timeline date formatting error:', error)
    return ''
  }
}

/**
 * Format for timeline time entries
 */
export function formatTimelineTime(date: string | Date | null | undefined): string {
  if (!date) return ''
  
  try {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return ''
    
    return dateObj.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  } catch (error) {
    console.warn('Timeline time formatting error:', error)
    return ''
  }
}

/**
 * Format for notifications (relative time)
 */
export function formatNotificationTime(date: string | Date): string {
  return formatRelativeTime(date)
}

/**
 * Format for ISO string (for API calls)
 */
export function toISOString(date: string | Date | null | undefined): string {
  if (!date) return ''
  
  try {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return ''
    return dateObj.toISOString()
  } catch (error) {
    console.warn('ISO string formatting error:', error)
    return ''
  }
}

/**
 * Format currency amounts consistently
 */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) return '$0'
  return `$${amount.toLocaleString()}`
}

/**
 * Format for input fields (YYYY-MM-DD)
 */
export function formatForInput(date: string | Date | null | undefined): string {
  if (!date) return ''
  
  try {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return ''
    return dateObj.toISOString().split('T')[0]
  } catch (error) {
    console.warn('Input formatting error:', error)
    return ''
  }
}

/**
 * Format for datetime-local input fields (YYYY-MM-DDTHH:MM)
 */
export function formatForDateTimeInput(date: string | Date | null | undefined): string {
  if (!date) return ''
  
  try {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return ''
    return dateObj.toISOString().slice(0, 16)
  } catch (error) {
    console.warn('DateTime input formatting error:', error)
    return ''
  }
}
