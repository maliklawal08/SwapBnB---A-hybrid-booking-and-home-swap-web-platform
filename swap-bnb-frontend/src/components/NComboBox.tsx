"use client"

import React, { useEffect, useRef, useState } from "react"

interface NComboBoxProps<T> {
  value?: string
  onChange?: (value: string) => void
  fetchOptions?: (q: string) => Promise<T[]>
  options?: T[]
  getOptionLabel?: (item: T) => string
  getOptionKey?: (item: T) => string | number
  onSelect?: (item: T) => void
  renderHover?: (item: T) => React.ReactNode
  placeholder?: string
  debounceMs?: number
}

export default function NComboBox<T extends any>({
  value = "",
  onChange,
  fetchOptions,
  options = [],
  getOptionLabel = (i: any) => String(i?.title ?? i?.name ?? i?.id ?? ""),
  getOptionKey = (i: any) => i?.id ?? getOptionLabel(i),
  renderHover,
  placeholder = "",
  debounceMs = 250,
  onSelect,
}: NComboBoxProps<T>) {
  const [input, setInput] = useState(value)
  const [items, setItems] = useState<T[]>(options)
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState<number>(-1)
  const [hovered, setHovered] = useState<any | null>(null)
  const timer = useRef<number | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setInput(value)
  }, [value])

  useEffect(() => {
    setItems(options)
  }, [options])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!containerRef.current) return
      if (!containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("click", onDoc)
    return () => document.removeEventListener("click", onDoc)
  }, [])

  useEffect(() => {
    if (!fetchOptions) return
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      try {
        const result = await fetchOptions(input)
        setItems(result || [])
        setOpen(true)
      } catch (err) {
        console.error("NComboBox fetch failed", err)
      }
    }, debounceMs) as unknown as number
    return () => { if (timer.current) window.clearTimeout(timer.current) }
  }, [input, fetchOptions, debounceMs])

  const handleSelect = (item: T) => {
    const v = String(getOptionKey(item))
    onChange?.(v)
    setInput(v)
    setOpen(false)
    // notify consumer about full item selection
    onSelect?.(item)
  }

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, items.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (highlight >= 0 && items[highlight]) handleSelect(items[highlight])
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={input}
        onChange={(e) => { setInput(e.target.value); onChange?.(e.target.value); setOpen(true) }}
        onFocus={() => { setOpen(true) }}
        onKeyDown={handleKey}
        placeholder={placeholder}
        className="w-full px-3 py-2 border rounded"
        aria-autocomplete="list"
        aria-expanded={open}
      />

      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border rounded shadow max-h-60 overflow-auto">
          {items.length === 0 ? (
            <div className="p-3 text-sm text-gray-500">No results</div>
          ) : (
            items.map((it, idx) => (
              <div
                key={String(getOptionKey(it))}
                className={`p-3 flex justify-between items-start hover:bg-gray-50 cursor-pointer ${idx === highlight ? "bg-gray-50" : ""}`}
                onMouseEnter={() => { setHighlight(idx); setHovered(it) }}
                onMouseLeave={() => setHovered(null)}
                onClick={() => handleSelect(it)}
              >
                <div>
                  <div className="font-medium">{getOptionLabel(it)}</div>
                </div>
                {renderHover ? <div className="ml-3 text-xs text-gray-500">...</div> : null}
              </div>
            ))
          )}
        </div>
      )}

      {/* external hover panel */}
      {hovered && renderHover && (
        <div className="absolute right-full mr-4 top-0 w-80 bg-white border rounded shadow-lg p-3 hidden lg:block">
          {renderHover(hovered)}
        </div>
      )}
    </div>
  )
}
