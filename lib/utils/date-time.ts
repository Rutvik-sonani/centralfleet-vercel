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
    const {
      includeTime = true,
      includeSeconds = false,
      use24Hour = false,
      includeTimezone = false,
      relative = false
    } = options

    // For date-only display, use local calendar day so we don't show "day behind" in western timezones
    const dateObj = includeTime
      ? (typeof date === 'string'
          ? (date.includes('T') ? new Date(date) : new Date(date + 'T12:00:00'))
          : new Date(date))
      : (parseDateForDisplay(date) ?? new Date(NaN))

    if (isNaN(dateObj.getTime())) {
      return typeof date === 'string' ? date : ''
    }
    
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
 * Parse a date for display so the calendar day doesn't shift in timezones behind UTC.
 * Date-only values (YYYY-MM-DD or UTC midnight) are parsed as local noon so the displayed day is correct.
 */
function parseDateForDisplay(date: string | Date | null | undefined): Date | null {
  if (date == null) return null
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : new Date(date.getTime())
    if (isNaN(dateObj.getTime())) return null
    const iso = dateObj.toISOString()
    const datePart = iso.split('T')[0]
    if (datePart && /^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      return new Date(datePart + 'T12:00:00')
    }
    return dateObj
  } catch {
    return null
  }
}

/**
 * Format for timeline entries (date only). Uses local calendar day to avoid "day behind" in western timezones.
 */
export function formatTimelineDate(date: string | Date | null | undefined): string {
  const dateObj = parseDateForDisplay(date)
  if (!dateObj) return ''
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

/**
 * Format for timeline time entries.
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
 * Format for input fields (YYYY-MM-DD). Uses local calendar day so the value doesn't shift timezone.
 */
export function formatForInput(date: string | Date | null | undefined): string {
  const dateObj = parseDateForDisplay(date)
  if (!dateObj) return ''
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Parse transit strings like "10-15", "10-15 days", or "5 days" into min/max day counts.
 */
export function parseTransitDaysRange(
  transitDaysString: string | number | null | undefined
): { minDays: number | null; maxDays: number | null } {
  if (transitDaysString == null || transitDaysString === '') {
    return { minDays: null, maxDays: null }
  }

  if (typeof transitDaysString === 'number' && !isNaN(transitDaysString)) {
    const days = Math.trunc(transitDaysString)
    return { minDays: days, maxDays: days }
  }

  const text = String(transitDaysString)
  const rangeMatch = text.match(/(\d+)\s*-\s*(\d+)/)
  if (rangeMatch) {
    return {
      minDays: parseInt(rangeMatch[1], 10),
      maxDays: parseInt(rangeMatch[2], 10),
    }
  }

  const singleMatch = text.match(/(\d+)/)
  if (singleMatch) {
    const days = parseInt(singleMatch[1], 10)
    return { minDays: days, maxDays: days }
  }

  return { minDays: null, maxDays: null }
}

function toLocalYmd(date: string | Date | null | undefined): string {
  if (date == null || date === '') return ''
  if (typeof date === 'string') {
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (match) return `${match[1]}-${match[2]}-${match[3]}`
  }

  const dateObj = date instanceof Date ? date : new Date(date)
  if (isNaN(dateObj.getTime())) return ''

  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Move weekend dates forward to the next Monday. */
export function snapToWorkingDayYmd(ymd: string): string {
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return ymd

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0)
  const dayOfWeek = date.getDay()
  if (dayOfWeek === 6) {
    date.setDate(date.getDate() + 2) // Saturday → Monday
  } else if (dayOfWeek === 0) {
    date.setDate(date.getDate() + 1) // Sunday → Monday
  }
  return toLocalYmd(date)
}

/** Add N working days (Mon–Fri only), starting after `ymd`. */
export function addWorkingDaysToYmd(ymd: string, workingDays: number): string {
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match || isNaN(workingDays) || workingDays < 0) return ''

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0)
  let daysAdded = 0

  while (daysAdded < workingDays) {
    date.setDate(date.getDate() + 1)
    const dayOfWeek = date.getDay()
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      daysAdded++
    }
  }

  return toLocalYmd(date)
}

/** Resolve transit day count: prefer max, fall back to min. */
export function resolveTransitWorkingDays(
  transitDaysString: string | number | null | undefined
): number | null {
  const { minDays, maxDays } = parseTransitDaysRange(transitDaysString)
  const transitDays = maxDays ?? minDays
  if (transitDays == null || isNaN(transitDays)) return null
  return transitDays
}

/**
 * Dispatch schedule dates:
 * - Pickup = base date (typically today), snapped to a working day
 * - Delivery = pickup + max transit working days (or min if no max)
 */
export function calculateDispatchScheduleDates(
  transitDaysString: string | number | null | undefined,
  pickupBaseDate: string | Date | null | undefined = new Date()
): { pickupDate: string; deliveryDate: string } | null {
  const rawPickup = toLocalYmd(pickupBaseDate)
  if (!rawPickup) return null

  const transitDays = resolveTransitWorkingDays(transitDaysString)
  if (transitDays == null) return null

  const pickupDate = snapToWorkingDayYmd(rawPickup)
  const deliveryDate = addWorkingDaysToYmd(pickupDate, transitDays)
  if (!deliveryDate) return null

  return { pickupDate, deliveryDate }
}

/**
 * Estimated pickup = order create date (snapped to next working day if weekend).
 * Estimated delivery = pickup + max transit working days (falls back to min if max is unavailable).
 * Saturdays and Sundays are skipped.
 */
export function calculateEstimatedDatesFromTransit(
  transitDaysString: string | number | null | undefined,
  orderCreateDate: string | Date | null | undefined
): { pickupDate: string; deliveryDate: string } | null {
  return calculateDispatchScheduleDates(transitDaysString, orderCreateDate)
}

/**
 * Build Date values (noon local) for Prisma from transit + order create date.
 */
export function buildEstimatedDateValuesFromTransit(
  transitDaysString: string | number | null | undefined,
  orderCreateDate: string | Date = new Date()
): { estimatedPickupDate: Date; estimatedDeliveryDate: Date } | null {
  const estimated = calculateEstimatedDatesFromTransit(transitDaysString, orderCreateDate)
  if (!estimated) return null

  const pickupParts = estimated.pickupDate.split('-').map(Number)
  const deliveryParts = estimated.deliveryDate.split('-').map(Number)
  if (pickupParts.length !== 3 || deliveryParts.length !== 3) return null

  return {
    estimatedPickupDate: new Date(pickupParts[0], pickupParts[1] - 1, pickupParts[2], 12, 0, 0),
    estimatedDeliveryDate: new Date(deliveryParts[0], deliveryParts[1] - 1, deliveryParts[2], 12, 0, 0),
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
