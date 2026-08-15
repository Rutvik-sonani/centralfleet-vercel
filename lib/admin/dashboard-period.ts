export const DASHBOARD_PERIOD_PRESETS = ['today', 'week', 'month', 'year'] as const

export type DashboardPeriodPreset = (typeof DASHBOARD_PERIOD_PRESETS)[number]

export type DashboardPeriod = {
  preset: DashboardPeriodPreset
  from: string
  to: string
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function atStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  const next = atStartOfDay(date)
  next.setDate(next.getDate() + days)
  return next
}

export function formatISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(value?: string | null): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

export function startOfWeek(date: Date): Date {
  const start = atStartOfDay(date)
  const day = start.getDay()
  const offset = day === 0 ? 6 : day - 1
  start.setDate(start.getDate() - offset)
  return start
}

export function endOfWeek(date: Date): Date {
  return addDays(startOfWeek(date), 6)
}

export function startOfMonth(year: number, month: number): Date {
  return new Date(year, month - 1, 1)
}

export function endOfMonth(year: number, month: number): Date {
  return new Date(year, month, 0)
}

export function defaultDashboardPeriod(now = new Date()): DashboardPeriod {
  return periodForMonthRange(now.getMonth() + 1, now.getFullYear(), now.getMonth() + 1, now.getFullYear())
}

export function periodForToday(now = new Date()): DashboardPeriod {
  const day = formatISODate(atStartOfDay(now))
  return { preset: 'today', from: day, to: day }
}

export function periodForWeekRange(fromDate: Date, toDate: Date): DashboardPeriod {
  const start = startOfWeek(fromDate)
  const end = endOfWeek(toDate)
  const rangeStart = start <= end ? start : startOfWeek(toDate)
  const rangeEnd = start <= end ? end : endOfWeek(fromDate)
  return {
    preset: 'week',
    from: formatISODate(rangeStart),
    to: formatISODate(rangeEnd),
  }
}

export function periodForMonthRange(
  fromMonth: number,
  fromYear: number,
  toMonth: number,
  toYear: number
): DashboardPeriod {
  let start = startOfMonth(fromYear, fromMonth)
  let end = endOfMonth(toYear, toMonth)
  if (start > end) {
    start = startOfMonth(toYear, toMonth)
    end = endOfMonth(fromYear, fromMonth)
  }
  return {
    preset: 'month',
    from: formatISODate(start),
    to: formatISODate(end),
  }
}

export function periodForYearRange(fromYear: number, toYear: number): DashboardPeriod {
  const startYear = Math.min(fromYear, toYear)
  const endYear = Math.max(fromYear, toYear)
  return {
    preset: 'year',
    from: formatISODate(new Date(startYear, 0, 1)),
    to: formatISODate(new Date(endYear, 11, 31)),
  }
}

export function createdAtFilterFromPeriod(from?: string | null, to?: string | null) {
  const fromDate = parseISODate(from)
  const toDate = parseISODate(to)
  if (!fromDate || !toDate) return undefined
  const start = fromDate <= toDate ? fromDate : toDate
  const end = fromDate <= toDate ? toDate : fromDate
  return {
    gte: start,
    lt: addDays(end, 1),
  }
}

function formatShortDate(date: Date): string {
  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}`
}

export function formatPeriodLabel(period: DashboardPeriod): string {
  const from = parseISODate(period.from)
  const to = parseISODate(period.to)
  if (!from || !to) return 'Select period'

  if (period.preset === 'today') return 'Today'

  if (period.preset === 'week') {
    if (formatISODate(from) === formatISODate(to) || formatISODate(endOfWeek(from)) === formatISODate(to)) {
      return `${formatShortDate(from)} – ${formatShortDate(endOfWeek(from))}`
    }
    if (from.getFullYear() === to.getFullYear()) {
      return `${formatShortDate(from)} – ${formatShortDate(to)}`
    }
    return `${formatShortDate(from)}, ${from.getFullYear()} – ${formatShortDate(to)}, ${to.getFullYear()}`
  }

  if (period.preset === 'month') {
    if (from.getFullYear() === to.getFullYear() && from.getMonth() === to.getMonth()) {
      return `${MONTH_LABELS[from.getMonth()]} ${from.getFullYear()}`
    }
    if (from.getFullYear() === to.getFullYear()) {
      return `${MONTH_LABELS[from.getMonth()]} – ${MONTH_LABELS[to.getMonth()]} ${to.getFullYear()}`
    }
    return `${MONTH_LABELS[from.getMonth()]} ${from.getFullYear()} – ${MONTH_LABELS[to.getMonth()]} ${to.getFullYear()}`
  }

  if (from.getFullYear() === to.getFullYear()) {
    return String(from.getFullYear())
  }
  return `${from.getFullYear()} – ${to.getFullYear()}`
}

export function isDashboardPeriodPreset(value: string): value is DashboardPeriodPreset {
  return (DASHBOARD_PERIOD_PRESETS as readonly string[]).includes(value)
}
