"use client"

import React from "react"

export default function FullScreenModal({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose}></div>
      <div className="relative w-full h-full bg-white overflow-auto p-6">
        <div className="flex justify-end mb-4">
          <button onClick={onClose} className="px-3 py-1 bg-gray-100 rounded">Close</button>
        </div>
        {children}
      </div>
    </div>
  )
}
