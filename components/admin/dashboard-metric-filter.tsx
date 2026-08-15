"use client"

import { useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  addDays,
  atStartOfDay,
  endOfWeek,
  formatISODate,
  formatPeriodLabel,
  parseISODate,
  periodForMonthRange,
  periodForToday,
  periodForWeekRange,
  periodForYearRange,
  startOfWeek,
  type DashboardPeriod,
  type DashboardPeriodPreset,
} from "@/lib/admin/dashboard-period"

const MONTHS = [
  { value: 1, label: "Jan" },
  { value: 2, label: "Feb" },
  { value: 3, label: "Mar" },
  { value: 4, label: "Apr" },
  { value: 5, label: "May" },
  { value: 6, label: "Jun" },
  { value: 7, label: "Jul" },
  { value: 8, label: "Aug" },
  { value: 9, label: "Sep" },
  { value: 10, label: "Oct" },
  { value: 11, label: "Nov" },
  { value: 12, label: "Dec" },
]

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 11 }, (_, i) => currentYear - i)

const PRESETS: { value: DashboardPeriodPreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
]

function draftForPreset(preset: DashboardPeriodPreset): DashboardPeriod {
  const now = new Date()
  if (preset === "today") return periodForToday(now)
  if (preset === "week") return periodForWeekRange(now, now)
  if (preset === "month") {
    return periodForMonthRange(now.getMonth() + 1, now.getFullYear(), now.getMonth() + 1, now.getFullYear())
  }
  return periodForYearRange(now.getFullYear(), now.getFullYear())
}

function WeekRangeCalendar({
  period,
  onChange,
}: {
  period: DashboardPeriod
  onChange: (period: DashboardPeriod) => void
}) {
  const selectedFrom = parseISODate(period.from) || startOfWeek(new Date())
  const selectedTo = parseISODate(period.to) || endOfWeek(new Date())
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(selectedFrom.getFullYear(), selectedFrom.getMonth(), 1))
  const [pickingEnd, setPickingEnd] = useState(false)

  const weeks = useMemo(() => {
    const first = startOfWeek(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1))
    const rows: Date[][] = []
    let cursor = first
    for (let week = 0; week < 6; week += 1) {
      const days: Date[] = []
      for (let day = 0; day < 7; day += 1) {
        days.push(addDays(cursor, day))
      }
      rows.push(days)
      cursor = addDays(cursor, 7)
    }
    return rows
  }, [visibleMonth])

  const inRange = (date: Date) => {
    const time = atStartOfDay(date).getTime()
    return time >= atStartOfDay(selectedFrom).getTime() && time <= atStartOfDay(selectedTo).getTime()
  }

  const pickWeek = (date: Date) => {
    if (!pickingEnd) {
      onChange(periodForWeekRange(date, date))
      setPickingEnd(true)
      return
    }
    onChange(periodForWeekRange(selectedFrom, date))
    setPickingEnd(false)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="h-7 w-7 rounded-md text-gray-500 hover:bg-gray-100"
          onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4 mx-auto" />
        </button>
        <p className="text-sm font-medium text-gray-900">
          {MONTH_NAMES[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
        </p>
        <button
          type="button"
          className="h-7 w-7 rounded-md text-gray-500 hover:bg-gray-100"
          onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4 mx-auto" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-px text-[10px] font-medium text-gray-400">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="h-6 flex items-center justify-center">{label}</div>
        ))}
      </div>
      <div className="space-y-1">
        {weeks.map((days) => {
          const weekStart = days[0]
          const isSelectedWeek = inRange(weekStart) || inRange(days[6])
          return (
            <button
              key={formatISODate(weekStart)}
              type="button"
              onClick={() => pickWeek(weekStart)}
              className={cn(
                "grid grid-cols-7 w-full rounded-md overflow-hidden",
                isSelectedWeek ? "bg-blue-50" : "hover:bg-gray-50"
              )}
            >
              {days.map((date) => {
                const outside = date.getMonth() !== visibleMonth.getMonth()
                const selected = inRange(date)
                const isToday = formatISODate(date) === formatISODate(new Date())
                return (
                  <span
                    key={formatISODate(date)}
                    className={cn(
                      "h-8 text-xs flex items-center justify-center",
                      outside && "text-gray-300",
                      selected && "text-blue-700 font-medium",
                      isToday && !selected && "text-blue-600 font-semibold"
                    )}
                  >
                    {date.getDate()}
                  </span>
                )
              })}
            </button>
          )
        })}
      </div>
      <p className="text-[11px] text-gray-500">
        {pickingEnd ? "Select the ending week." : "Select a start week, then an end week."}
      </p>
    </div>
  )
}

export function DashboardMetricFilter({
  period,
  onApply,
}: {
  period: DashboardPeriod
  onApply: (period: DashboardPeriod) => void
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DashboardPeriod>(period)

  const openFilter = (nextOpen: boolean) => {
    if (nextOpen) setDraft(period)
    setOpen(nextOpen)
  }

  const applyPreset = (preset: DashboardPeriodPreset) => {
    if (preset === draft.preset) {
      if (preset === "today") {
        onApply(draft)
        setOpen(false)
      }
      return
    }
    const next = draftForPreset(preset)
    setDraft(next)
    if (preset === "today") {
      onApply(next)
      setOpen(false)
    }
  }

  const applyDraft = () => {
    onApply(draft)
    setOpen(false)
  }

  const fromDate = parseISODate(draft.from) || new Date()
  const toDate = parseISODate(draft.to) || new Date()

  return (
    <Popover open={open} onOpenChange={openFilter}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "h-7 w-7 rounded-md flex items-center justify-center flex-shrink-0 text-gray-400 hover:bg-gray-100 hover:text-gray-700",
            open && "bg-gray-100 text-gray-700"
          )}
          aria-label="Filter period"
        >
          <Filter className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[300px] p-3"
        collisionPadding={12}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          const target = event.target as HTMLElement
          if (target.closest("[data-radix-select-content]")) {
            event.preventDefault()
          }
        }}
      >
        <div className="grid grid-cols-4 gap-1 mb-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => applyPreset(preset.value)}
              className={cn(
                "h-8 rounded-md text-xs font-medium",
                draft.preset === preset.value
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {draft.preset !== "today" && (
          <p className="text-[11px] text-gray-500 mb-2">{formatPeriodLabel(draft)}</p>
        )}

        {draft.preset === "week" && (
          <WeekRangeCalendar period={draft} onChange={setDraft} />
        )}

        {draft.preset === "month" && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <p className="text-[11px] text-gray-500">From</p>
              <Select
                value={String(fromDate.getMonth() + 1)}
                onValueChange={(value) => setDraft(periodForMonthRange(Number(value), fromDate.getFullYear(), toDate.getMonth() + 1, toDate.getFullYear()))}
              >
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS.map((month) => (
                    <SelectItem key={month.value} value={String(month.value)}>{month.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={String(fromDate.getFullYear())}
                onValueChange={(value) => setDraft(periodForMonthRange(fromDate.getMonth() + 1, Number(value), toDate.getMonth() + 1, toDate.getFullYear()))}
              >
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] text-gray-500">To</p>
              <Select
                value={String(toDate.getMonth() + 1)}
                onValueChange={(value) => setDraft(periodForMonthRange(fromDate.getMonth() + 1, fromDate.getFullYear(), Number(value), toDate.getFullYear()))}
              >
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS.map((month) => (
                    <SelectItem key={month.value} value={String(month.value)}>{month.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={String(toDate.getFullYear())}
                onValueChange={(value) => setDraft(periodForMonthRange(fromDate.getMonth() + 1, fromDate.getFullYear(), toDate.getMonth() + 1, Number(value)))}
              >
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={`to-${year}`} value={String(year)}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {draft.preset === "year" && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <p className="text-[11px] text-gray-500">From</p>
              <Select
                value={String(fromDate.getFullYear())}
                onValueChange={(value) => setDraft(periodForYearRange(Number(value), toDate.getFullYear()))}
              >
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] text-gray-500">To</p>
              <Select
                value={String(toDate.getFullYear())}
                onValueChange={(value) => setDraft(periodForYearRange(fromDate.getFullYear(), Number(value)))}
              >
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={`to-${year}`} value={String(year)}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {draft.preset !== "today" && (
          <Button type="button" size="sm" className="w-full mt-3 h-8 text-xs" onClick={applyDraft}>
            Apply
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
