import React, { useEffect, useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import { MapPin, Calendar, Users, Bed, Bath, DollarSign, ArrowLeft, Check, X, Ban, Home } from "lucide-react"
import ConfirmDialog from "../components/ConfirmDialog"
import ToastContainer, { Toast } from "../components/ToastContainer"

export default function SwapDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const [swap, setSwap] = useState<any | null>(null)
  const [loadingSwap, setLoadingSwap] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmOpts, setConfirmOpts] = useState<{ title?: string; message?: string; action?: string } | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    if (!loading && !user) navigate("/login")
  }, [user, loading, navigate])

  useEffect(() => {
    if (user && id) loadSwap()
  }, [user, id])

  const loadSwap = async () => {
    setLoadingSwap(true)
    try {
      const res = await fetch(`/api/swaps/${id}`, { credentials: "include" })
      if (!res.ok) throw new Error("Failed to load swap")
      const d = await res.json()
      setSwap(d)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingSwap(false)
    }
  }

  const accept = async () => {
    try {
      const res = await fetch(`/api/swaps/${id}/accept`, {
        method: "POST",
        credentials: "include",
      })
      if (!res.ok) throw new Error("Failed to accept swap")
      await loadSwap()
      addToast({ message: "Swap accepted", type: "success" })
    } catch (err) {
      console.error(err)
      addToast({ message: (err as Error).message || "Failed to accept swap", type: "error" })
    }
  }

  const decline = async () => {
    try {
      const res = await fetch(`/api/swaps/${id}/decline`, {
        method: "POST",
        credentials: "include",
      })
      if (!res.ok) throw new Error("Failed to decline swap")
      await loadSwap()
      addToast({ message: "Swap declined", type: "success" })
    } catch (err) {
      console.error(err)
      addToast({ message: (err as Error).message || "Failed to decline swap", type: "error" })
    }
  }

  const cancel = async () => {
    try {
      const res = await fetch(`/api/swaps/${id}/cancel`, {
        method: "POST",
        credentials: "include",
      })
      if (!res.ok) throw new Error("Failed to cancel swap")
      await loadSwap()
      addToast({ message: "Swap cancelled", type: "success" })
    } catch (err) {
      console.error(err)
      addToast({ message: (err as Error).message || "Failed to cancel swap", type: "error" })
    }
  }

  const addToast = (t: { message: string; type?: Toast['type'] }) => {
    const id = String(Date.now())
    setToasts((s) => [...s, { id, message: t.message, type: t.type }])
  }

  const removeToast = (id: string) => setToasts((s) => s.filter((t) => t.id !== id))

  const openConfirm = (opts: { title?: string; message?: string; action: string }) => {
    setConfirmOpts(opts)
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    setConfirmOpen(false)
    if (!confirmOpts) return
    if (confirmOpts.action === 'accept') await accept()
    if (confirmOpts.action === 'decline') await decline()
    if (confirmOpts.action === 'cancel') await cancel()
    setConfirmOpts(null)
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; icon: any }> = {
      accepted: { bg: "bg-green-100", text: "text-green-800", icon: Check },
      rejected: { bg: "bg-red-100", text: "text-red-800", icon: X },
      pending: { bg: "bg-yellow-100", text: "text-yellow-800", icon: Calendar },
      cancelled: { bg: "bg-gray-100", text: "text-gray-800", icon: Ban },
    }
    return styles[status] || styles.cancelled
  }

  if (loading || !user) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <Link 
          to="/swaps" 
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft size={20} />
          <span className="font-medium">Back to Swaps</span>
        </Link>

        {loadingSwap ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Loading swap details...</p>
          </div>
        ) : !swap ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Home size={40} className="text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Swap Not Found</h2>
            <p className="text-gray-600 mb-6">This swap proposal doesn't exist or you don't have access to it.</p>
            <Link to="/swaps" className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors">
              View All Swaps
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-[#dc143c] px-8 py-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-red-100 text-sm font-medium mb-1">Swap Proposal</div>
                    <h1 className="text-3xl font-bold text-white">#{swap.id}</h1>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                    {React.createElement(getStatusBadge(swap.status).icon, { 
                      size: 18, 
                      className: "text-white" 
                    })}
                    <span className="text-white font-semibold capitalize">{swap.status}</span>
                  </div>
                </div>
              </div>

              {/* Properties Grid */}
              <div className="p-8">
                <div className="grid md:grid-cols-[1fr_auto_1fr] gap-8">
                  {/* Proposer Property */}
                  <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-6 border-2 border-red-100">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                        <Home size={20} className="text-white" />
                      </div>
                      <div>
                        <div className="text-xs text-red-600 font-semibold uppercase">Offering</div>
                        <div className="text-sm text-gray-600">{swap.proposer_name}</div>
                      </div>
                    </div>

                    <h3 className="text-2xl font-bold text-gray-900 mb-3">{swap.proposer_property_title}</h3>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-start gap-2 text-sm text-gray-700">
                        <MapPin size={16} className="mt-0.5 flex-shrink-0 text-red-500" />
                        <span>{[swap.proposer_county, swap.proposer_state, swap.proposer_country].filter(Boolean).join(", ")}</span>
                      </div>

                      <div className="flex items-center gap-2 text-sm bg-white rounded-lg px-3 py-2">
                        <Calendar size={16} className="text-red-500" />
                        <span className="font-medium">{swap.proposer_check_in}</span>
                        <span className="text-gray-400">→</span>
                        <span className="font-medium">{swap.proposer_check_out}</span>
                      </div>
                    </div>

                    {swap.proposer_description && (
                      <p className="text-sm text-gray-700 mb-4 leading-relaxed bg-white rounded-lg p-3">
                        {swap.proposer_description}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="bg-white rounded-lg p-3 text-center">
                        <Bed size={18} className="mx-auto mb-1 text-red-500" />
                        <div className="text-xs text-gray-500">Bedrooms</div>
                        <div className="font-semibold text-gray-900">{swap.proposer_bedrooms ?? '—'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center">
                        <Bath size={18} className="mx-auto mb-1 text-red-500" />
                        <div className="text-xs text-gray-500">Bathrooms</div>
                        <div className="font-semibold text-gray-900">{swap.proposer_bathrooms ?? '—'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center">
                        <Users size={18} className="mx-auto mb-1 text-red-500" />
                        <div className="text-xs text-gray-500">Guests</div>
                        <div className="font-semibold text-gray-900">{swap.proposer_max_guests ?? '—'}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-white rounded-lg px-4 py-3">
                      <DollarSign size={18} className="text-red-500" />
                      <span className="text-lg font-bold text-gray-900">${swap.proposer_price_per_night ?? 0}</span>
                      <span className="text-sm text-gray-500">/ night</span>
                    </div>
                  </div>

                  {/* Swap Arrow */}
                  <div className="flex items-center justify-center">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg ${
                      swap.status === 'accepted' 
                        ? 'bg-gradient-to-br from-green-400 to-green-600' 
                        : swap.status === 'rejected'
                        ? 'bg-gradient-to-br from-red-400 to-red-600'
                        : 'bg-gradient-to-br from-red-500 to-pink-500'
                    }`}>
                      <span className="text-3xl text-white">⇄</span>
                    </div>
                  </div>

                  {/* Target Property */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border-2 border-blue-100">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                        <Home size={20} className="text-white" />
                      </div>
                      <div>
                        <div className="text-xs text-blue-600 font-semibold uppercase">Requesting</div>
                        <div className="text-sm text-gray-600">{swap.target_name}</div>
                      </div>
                    </div>

                    <h3 className="text-2xl font-bold text-gray-900 mb-3">{swap.target_property_title}</h3>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-start gap-2 text-sm text-gray-700">
                        <MapPin size={16} className="mt-0.5 flex-shrink-0 text-blue-500" />
                        <span>{[swap.target_county, swap.target_state, swap.target_country].filter(Boolean).join(", ")}</span>
                      </div>

                      <div className="flex items-center gap-2 text-sm bg-white rounded-lg px-3 py-2">
                        <Calendar size={16} className="text-blue-500" />
                        <span className="font-medium">{swap.target_check_in}</span>
                        <span className="text-gray-400">→</span>
                        <span className="font-medium">{swap.target_check_out}</span>
                      </div>
                    </div>

                    {swap.target_description && (
                      <p className="text-sm text-gray-700 mb-4 leading-relaxed bg-white rounded-lg p-3">
                        {swap.target_description}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="bg-white rounded-lg p-3 text-center">
                        <Bed size={18} className="mx-auto mb-1 text-blue-500" />
                        <div className="text-xs text-gray-500">Bedrooms</div>
                        <div className="font-semibold text-gray-900">{swap.target_bedrooms ?? '—'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center">
                        <Bath size={18} className="mx-auto mb-1 text-blue-500" />
                        <div className="text-xs text-gray-500">Bathrooms</div>
                        <div className="font-semibold text-gray-900">{swap.target_bathrooms ?? '—'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center">
                        <Users size={18} className="mx-auto mb-1 text-blue-500" />
                        <div className="text-xs text-gray-500">Guests</div>
                        <div className="font-semibold text-gray-900">{swap.target_max_guests ?? '—'}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-white rounded-lg px-4 py-3">
                      <DollarSign size={18} className="text-blue-500" />
                      <span className="text-lg font-bold text-gray-900">${swap.target_price_per_night ?? 0}</span>
                      <span className="text-sm text-gray-500">/ night</span>
                    </div>
                  </div>
                </div>

                {/* Deposit Info */}
                {swap.deposit > 0 && (
                  <div className="mt-8 bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-200 rounded-xl p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center">
                        <DollarSign size={24} className="text-white" />
                      </div>
                      <div>
                        <div className="text-sm text-amber-700 font-semibold">Security Deposit</div>
                        <div className="text-2xl font-bold text-gray-900">${swap.deposit}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex flex-wrap gap-3">
                {swap.status === 'pending' && swap.target_user_id === user.id && (
                  <>
                    <button 
                      onClick={() => openConfirm({ title: 'Accept swap', message: 'Are you sure you want to accept this swap proposal?', action: 'accept' })} 
                      className="flex-1 min-w-[200px] flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-xl hover:bg-green-700 transition-colors font-semibold shadow-md hover:shadow-lg"
                    >
                      <Check size={20} />
                      Accept Swap
                    </button>
                    <button 
                      onClick={() => openConfirm({ title: 'Decline swap', message: 'Are you sure you want to decline this swap proposal?', action: 'decline' })} 
                      className="flex-1 min-w-[200px] flex items-center justify-center gap-2 bg-white text-red-600 px-6 py-3 rounded-xl hover:bg-red-50 transition-colors font-semibold border-2 border-red-200"
                    >
                      <X size={20} />
                      Decline Swap
                    </button>
                  </>
                )}

                {swap.status === 'pending' && swap.proposer_user_id === user.id && (
                  <button 
                    onClick={() => openConfirm({ title: 'Cancel proposal', message: 'Are you sure you want to cancel this swap proposal?', action: 'cancel' })} 
                    className="flex-1 min-w-[200px] flex items-center justify-center gap-2 bg-white text-gray-700 px-6 py-3 rounded-xl hover:bg-gray-50 transition-colors font-semibold border-2 border-gray-300"
                  >
                    <Ban size={20} />
                    Cancel Proposal
                  </button>
                )}

                {swap.status !== 'pending' && (
                  <div className="flex-1 text-center py-3">
                    <p className="text-gray-600">
                      This swap proposal has been <span className="font-semibold">{swap.status}</span>.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Confirm dialog and toasts */}
      <ConfirmDialog
        open={confirmOpen}
        title={confirmOpts?.title}
        message={confirmOpts?.message}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  )
}