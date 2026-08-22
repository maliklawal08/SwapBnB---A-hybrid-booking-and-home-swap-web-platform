import React, { useEffect, useState } from "react"
import { useSearchParams, Link } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"

export default function SwapConfirmationPage() {
  const [params] = useSearchParams()
  const swapId = params.get("swapId")
  const { user } = useAuth()
  const [swap, setSwap] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!swapId) return
    const load = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/swaps/${swapId}`, { credentials: "include" })
        if (!res.ok) throw new Error("Failed to load swap")
        const d = await res.json()
        setSwap(d)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [swapId])

  if (!swapId) return <div className="p-8">No swap specified.</div>

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold mb-4">Swap Proposal Submitted</h1>
        {loading && <div>Loading...</div>}
        {!loading && swap && (
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="mb-4">
              <div className="font-medium">Proposer Property</div>
              <div className="text-sm text-gray-600">{swap.proposer_property_title} — {swap.proposer_city}</div>
              <div className="text-sm">{swap.proposer_check_in} → {swap.proposer_check_out}</div>
            </div>
            <div className="mb-4">
              <div className="font-medium">Target Property</div>
              <div className="text-sm text-gray-600">{swap.target_property_title} — {swap.target_city}</div>
              <div className="text-sm">{swap.target_check_in} → {swap.target_check_out}</div>
            </div>
            <div className="mb-4">
              <div className="font-medium">Deposit</div>
              <div className="text-sm">{swap.deposit ? `$${swap.deposit}` : "No deposit"}</div>
            </div>
            <div className="flex gap-3">
              <Link to="/swaps" className="px-4 py-2 bg-gray-100 rounded">View All Swaps</Link>
              <Link to={`/swaps/${swap.id}`} className="px-4 py-2 bg-blue-600 text-white rounded">View Swap Details</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
