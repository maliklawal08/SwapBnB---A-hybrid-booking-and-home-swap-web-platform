import { useEffect, useState } from "react"
import { Loader2, CheckCircle, XCircle } from "lucide-react"
import { useAdminGate } from "../hooks/useAdminGate"
import { adminApi } from "../services/admin"
import { api } from "../services/api"
import AdminTabs from "../components/AdminTabs"
import AdminPagination from "../components/AdminPagination"
import ConfirmDialog from "../components/ConfirmDialog"

const swapStatuses = ["pending", "accepted", "declined", "completed"]

export default function AdminSwapsPage() {
  const { ready, loading } = useAdminGate()
  const [records, setRecords] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 12
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState("all")
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; action: () => void; title: string; message: string }>({ open: false, action: () => {}, title: "", message: "" })

  useEffect(() => {
    if (!ready) return
    const load = async () => {
      setLoadingData(true)
      setError(null)
      try {
        const res = await adminApi.getSwaps({
          page,
          pageSize,
          status: status === "all" ? undefined : status,
        })
        setRecords(res.data)
        setTotal(res.total)
      } catch (err: any) {
        console.error(err)
        setError(err?.response?.data?.error || "Failed to load swaps")
      } finally {
        setLoadingData(false)
      }
    }
    load()
  }, [ready, page, pageSize, status])

  const updateSwapStatus = async (swapId: number, newStatus: string) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.put(`/swaps/${swapId}`, { status: newStatus })
      setMessage(`Swap ${newStatus}`)
      const res = await adminApi.getSwaps({ page, pageSize, status: status === "all" ? undefined : status })
      setRecords(res.data)
      setTotal(res.total)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to update swap")
    } finally {
      setBusy(false)
    }
  }

  const confirmUpdateSwapStatus = (swapId: number, newStatus: string, swapTitle: string) => {
    const actionMap: Record<string, { title: string; message: string }> = {
      accepted: {
        title: "Accept Swap",
        message: `Are you sure you want to accept swap #${swapId} (${swapTitle})? Both parties will be notified.`
      },
      declined: {
        title: "Decline Swap",
        message: `Are you sure you want to decline swap #${swapId} (${swapTitle})? Both parties will be notified.`
      },
      completed: {
        title: "Complete Swap",
        message: `Are you sure you want to mark swap #${swapId} (${swapTitle}) as completed?`
      }
    }

    const config = actionMap[newStatus] || { title: "Update Swap", message: `Update swap #${swapId} status to ${newStatus}?` }

    setConfirmDialog({
      open: true,
      action: () => {
        updateSwapStatus(swapId, newStatus)
        setConfirmDialog({ ...confirmDialog, open: false })
      },
      title: config.title,
      message: config.message
    })
  }

  if (!ready || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#dc143c] animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <header className="space-y-4">
        <div>
          <p className="text-sm uppercase text-gray-500">Admin</p>
          <h1 className="text-3xl font-bold">Swaps monitor</h1>
        </div>
        <AdminTabs />
      </header>

      <section className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        {message && <div className="bg-green-50 text-green-700 px-4 py-2 rounded-lg">{message}</div>}
        <div className="grid md:grid-cols-2 gap-4">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="all">All statuses</option>
            {swapStatuses.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        {error && <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg">{error}</div>}

        {loadingData ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 text-[#dc143c] animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-sm text-gray-500">No swaps yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">Swap</th>
                  <th className="py-2 pr-4">Proposer</th>
                  <th className="py-2 pr-4">Target</th>
                  <th className="py-2 pr-4">Dates</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((swap) => (
                  <tr key={swap.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4">
                      <p className="font-semibold">#{swap.id}</p>
                      <p className="text-xs text-gray-500">Deposit £{Number(swap.deposit || 0).toFixed(2)}</p>
                    </td>
                    <td className="py-2 pr-4">
                      <p className="font-semibold">{swap.proposerTitle || swap.proposer_property_id}</p>
                      <p className="text-xs text-gray-500">{swap.proposerName || "—"}</p>
                      <p className="text-xs text-gray-400">{swap.proposer_check_in} → {swap.proposer_check_out}</p>
                    </td>
                    <td className="py-2 pr-4">
                      <p className="font-semibold">{swap.targetTitle || swap.target_property_id}</p>
                      <p className="text-xs text-gray-500">{swap.targetName || "—"}</p>
                      <p className="text-xs text-gray-400">{swap.target_check_in} → {swap.target_check_out}</p>
                    </td>
                    <td className="py-2 pr-4">
                      <p>{swap.proposer_check_in}</p>
                      <p className="text-xs text-gray-500">vs {swap.target_check_in}</p>
                    </td>
                    <td className="py-2 pr-4">
                      <span className="px-2 py-1 rounded-full bg-gray-100 capitalize">{swap.status}</span>
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex gap-1">
                        {swap.status !== "accepted" && swap.status !== "completed" && (
                          <button
                            onClick={() => confirmUpdateSwapStatus(swap.id, "accepted", `${swap.proposerTitle} ⇄ ${swap.targetTitle}`)}
                            disabled={busy}
                            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                            title="Accept swap"
                          >
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </button>
                        )}
                        {swap.status !== "declined" && swap.status !== "completed" && (
                          <button
                            onClick={() => confirmUpdateSwapStatus(swap.id, "declined", `${swap.proposerTitle} ⇄ ${swap.targetTitle}`)}
                            disabled={busy}
                            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                            title="Decline swap"
                          >
                            <XCircle className="w-4 h-4 text-red-600" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination page={page} pageSize={pageSize} total={total} onChange={setPage} />
      </section>

      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.action}
        onCancel={() => setConfirmDialog({ ...confirmDialog, open: false })}
        confirmLabel="Confirm"
        cancelLabel="Cancel"
      />
    </div>
  )
}
