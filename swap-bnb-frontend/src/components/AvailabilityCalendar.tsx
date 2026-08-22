"use client"

import React, { useState } from "react"

interface Range {
  start: string
  end: string
  type?: string
  status?: string
}

function toDateOnly(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function inRange(day: Date, r: Range) {
  const start = new Date(r.start)
  const end = new Date(r.end)
  // treat end as exclusive
  return toDateOnly(day) >= toDateOnly(start) && toDateOnly(day) < toDateOnly(end)
}

export default function AvailabilityCalendar({ ranges }: { ranges: Range[] }) {
  const [current, setCurrent] = useState(new Date())

  const year = current.getFullYear()
  const month = current.getMonth()

  const firstOfMonth = new Date(year, month, 1)
  const startDay = firstOfMonth.getDay() // 0-6 Sun-Sat
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const prev = () => setCurrent(new Date(year, month - 1, 1))
  const next = () => setCurrent(new Date(year, month + 1, 1))

  const weeks: (number | null)[] = []
  for (let i = 0; i < startDay; i++) weeks.push(null)
  for (let d = 1; d <= daysInMonth; d++) weeks.push(d)

  // Colors for booked/swapped days (lighter shade of #dc143c)
  const bookedBg = '#fde6e8'
  const bookedText = '#7a0312'

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center justify-between mb-3">
        <button onClick={prev} className="px-2 py-1 rounded bg-gray-100">◀</button>
        <div className="font-semibold">{current.toLocaleString(undefined, { month: "long", year: "numeric" })}</div>
        <button onClick={next} className="px-2 py-1 rounded bg-gray-100">▶</button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-xs text-center text-gray-600 mb-2">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-sm">
        {weeks.map((d, idx) => {
          if (d === null) return <div key={idx} className="h-12"></div>
          const date = new Date(year, month, d)
          const matched = ranges.find(r => inRange(date, r))
          const today = toDateOnly(new Date())
          const isPast = toDateOnly(date) < today

          // booking or swap use the custom booked color (defined above)

          let className = 'h-12 p-1 rounded flex items-start justify-center '
          let innerStyle: React.CSSProperties | undefined
          if (matched) {
            if (matched.type === 'blocked') {
              className += 'bg-yellow-100 text-yellow-900'
            } else {
              // booking or swap use the custom booked color
              innerStyle = { backgroundColor: bookedBg, color: bookedText }
            }
          } else if (isPast) {
            className += 'bg-gray-50 text-gray-400'
          } else {
            className += 'bg-gray-50'
          }

          return (
            <div key={idx} className={className} style={innerStyle}>
              <div className="w-full text-center">{d}</div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 text-xs text-gray-600">
        <div><span className="inline-block w-3 h-3" style={{backgroundColor: bookedBg}}></span> Booked / Swapped</div>
        <div className="mt-1"><span className="inline-block w-3 h-3 bg-yellow-100 rounded-sm mr-2 align-middle"></span>Blocked</div>
        <div className="mt-1"><span className="inline-block w-3 h-3 bg-gray-100 rounded-sm mr-2 align-middle"></span>Past days</div>
      </div>
    </div>
  )
}
