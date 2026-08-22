"use client"

import React, { useEffect, useState } from "react"
import { api } from "../services/api"
import PropertyCard from "./../components/PropertyCard"

export default function PropertySearchModal({ onSelect }: { onSelect: (p: any) => void }) {
  const [properties, setProperties] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState("")
  const [country, setCountry] = useState("")
  const [state, setState] = useState("")
  const [county, setCounty] = useState("")

  const fetch = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (query) params.search = query
      if (country) params.country = country
      if (state) params.state = state
      if (county) params.county = county
      const res = await api.get("/properties", { params })
      const normalized = (res.data || []).map((p: any) => ({ ...p, amenities: typeof p.amenities === 'string' ? JSON.parse(p.amenities||'[]') : p.amenities || [] }))
      setProperties(normalized)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetch()
  }, [])

  return (
    <div>
      <div className="mb-4 grid grid-cols-1 md:grid-cols-4 gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or description" className="px-3 py-2 border rounded" />
        <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" className="px-3 py-2 border rounded" />
        <input value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="px-3 py-2 border rounded" />
        <input value={county} onChange={(e) => setCounty(e.target.value)} placeholder="County" className="px-3 py-2 border rounded" />
      </div>

      <div className="mb-4 flex gap-2">
        <button onClick={fetch} className="bg-red-600 text-white px-4 py-2 rounded">Search</button>
        <button onClick={() => { setQuery(''); setCountry(''); setState(''); setCounty(''); fetch() }} className="bg-gray-100 px-4 py-2 rounded">Reset</button>
      </div>

      <div>
        {loading ? (
          <div>Loading...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 xl:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
            {properties.map(p => (
              <div key={p.id} className="cursor-pointer" onClick={() => onSelect(p)}>
                <PropertyCard property={p} link={false} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
