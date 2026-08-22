import React, { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Range = { start: string; end: string; type?: string }

interface DateRangePickerProps {
  value?: { start?: string; end?: string }
  onChange?: (v: { start?: string; end?: string }) => void
  availabilityRanges?: Range[]
  minDate?: string
  maxDate?: string
  className?: string
  showMonths?: number
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1)
}

function formatISO(d: Date) {
  return d.toISOString().slice(0, 10)
}

function inRange(dateISO: string, range: Range) {
  return dateISO >= range.start && dateISO < range.end
}

function isBlocked(dateISO: string, availability: Range[]) {
  for (const r of availability || []) {
    if (inRange(dateISO, r)) return true
  }
  return false
}

export default function DateRangePicker({
  value,
  onChange,
  availabilityRanges = [],
  minDate,
  maxDate,
  className = "",
  showMonths = 2,
}: DateRangePickerProps) {
  const [currentMonth, setCurrentMonth] = useState<Date>(
    value?.start ? startOfMonth(new Date(value.start)) : startOfMonth(new Date())
  )
  const [local, setLocal] = useState<{ start?: string; end?: string }>(value || {})

  const handleDayClick = (iso: string) => {
    if (isBlocked(iso, availabilityRanges)) return
    
    // If no start, set start
    if (!local.start || (local.start && local.end)) {
      setLocal({ start: iso })
      onChange?.({ start: iso })
      return
    }
    
    // if start exists and end empty: set end (must be after start)
    if (local.start && !local.end) {
      if (iso <= local.start) {
        // choose a later date; restart range
        setLocal({ start: iso })
        onChange?.({ start: iso })
        return
      }
      setLocal({ start: local.start, end: iso })
      onChange?.({ start: local.start, end: iso })
      return
    }
  }

  const goToPrevMonth = () => {
    setCurrentMonth(addMonths(currentMonth, -1))
  }

  const goToNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  const renderMonth = (monthDate: Date, idx: number) => {
    const year = monthDate.getFullYear()
    const month = monthDate.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const days = []
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} />)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      const iso = formatISO(date)
      
      // Find if this date falls inside any availability range
      const matched = availabilityRanges.find((r) => inRange(iso, r))
      const inBlocked = !!matched && matched.type === "blocked"
      const inBookedOrSwap = !!matched && (matched.type === "booking" || matched.type === "swap")

      const disabled = (minDate && iso < minDate) || (maxDate && iso > maxDate) || inBlocked || inBookedOrSwap
      const isPast = date < new Date(new Date().setHours(0, 0, 0, 0))
      const isStart = local.start === iso
      const isEnd = local.end === iso
      const isInRange = local.start && local.end && iso > local.start && iso < local.end

      const bookedBg = "#fde6e8"
      const bookedText = "#7a0312"

      const btnStyle: React.CSSProperties | undefined = inBookedOrSwap
        ? { backgroundColor: bookedBg, color: bookedText }
        : undefined

      days.push(
        <button
          key={day}
          type="button"
          onClick={() => handleDayClick(iso)}
          disabled={disabled || isPast}
          style={btnStyle}
          className={`
            h-11 w-11 flex items-center justify-center text-sm rounded-full
            transition-all
            ${disabled || isPast ? "text-gray-300 cursor-not-allowed" : "hover:border hover:border-gray-900"}
            ${isStart || isEnd ? "bg-gray-900 text-white hover:border-0" : ""}
            ${isInRange ? "bg-gray-100" : ""}
          `}
        >
          {day}
        </button>
      )
    }

    return (
      <div key={idx} className="flex-1 min-w-[280px] transition-all">
        <div className="text-center font-semibold mb-4">
          {monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </div>
        <div className="grid grid-cols-7 gap-1 mb-3 text-xs text-gray-600 font-medium transition-all">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
            <div key={d} className="text-center h-8 flex items-center justify-center transition-all">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">{days}</div>
      </div>
    )
  }

  const months = Array.from({ length: showMonths }, (_, i) => addMonths(currentMonth, i))

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-6 transition-all">
        <button
          type="button"
          onClick={goToPrevMonth}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex gap-8 flex-1 justify-center">{months.map((m, idx) => renderMonth(m, idx))}</div>
        <button
          type="button"
          onClick={goToNextMonth}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ChevronRight size={20} />
        </button>
      </div>
      {availabilityRanges.length > 0 && (
        <div className="mt-4 text-xs text-gray-600 text-center">
          Click once to set check-in, click again to set check-out. Blocked dates are disabled.
        </div>
      )}
    </div>
  )
}
