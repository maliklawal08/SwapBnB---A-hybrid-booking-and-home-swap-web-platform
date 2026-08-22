import { useEffect, useState } from "react"
import { Loader2, CheckCircle, XCircle, RefreshCw } from "lucide-react"
import { useAdminGate } from "../hooks/useAdminGate"
import { adminApi } from "../services/admin"
import { api } from "../services/api"
import AdminTabs from "../components/AdminTabs"
import AdminPagination from "../components/AdminPagination"
import ConfirmDialog from "../components/ConfirmDialog"

const bookingStatuses = ["pending_payment", "confirmed", "completed", "cancelled"]

export default function AdminBookingsPage() {
  const { ready, loading } = useAdminGate()
  const [records, setRecords] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 12
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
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
        const res = await adminApi.getBookings({
          page,
          pageSize,
          search: search || undefined,
          status: status === "all" ? undefined : status,
        })
        setRecords(res.data)
        setTotal(res.total)
      } catch (err: any) {
        console.error(err)
        setError(err?.response?.data?.error || "Failed to load bookings")
      } finally {
        setLoadingData(false)
      }
    }
    load()
  }, [ready, page, pageSize, search, status])

  const updateBookingStatus = async (bookingId: number, newStatus: string) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.post(`/admin/bookings/${bookingId}/resolve`, { status: newStatus })
      setMessage(`Booking ${newStatus}`)
      const res = await adminApi.getBookings({ page, pageSize, search: search || undefined, status: status === "all" ? undefined : status })
      setRecords(res.data)
      setTotal(res.total)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to update booking")
    } finally {
      setBusy(false)
    }
  }

  const confirmUpdateBookingStatus = (bookingId: number, newStatus: string, propertyTitle: string, guestName: string) => {
    const actionMap: Record<string, { title: string; message: string }> = {
      confirmed: {
        title: "Confirm Booking",
        message: `Are you sure you want to confirm booking #${bookingId} for ${guestName} at ${propertyTitle}?`
      },
      completed: {
        title: "Complete Booking",
        message: `Are you sure you want to mark booking #${bookingId} for ${guestName} at ${propertyTitle} as completed?`
      },
      cancelled: {
        title: "Cancel Booking",
        message: `Are you sure you want to cancel booking #${bookingId} for ${guestName} at ${propertyTitle}? This may trigger a refund.`
      }
    }

    const config = actionMap[newStatus] || { title: "Update Booking", message: `Update booking #${bookingId} status to ${newStatus}?` }

    setConfirmDialog({
      open: true,
      action: () => {
        updateBookingStatus(bookingId, newStatus)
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
          <h1 className="text-3xl font-bold">Bookings control</h1>
        </div>
        <AdminTabs />
      </header>

      <section className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        {message && <div className="bg-green-50 text-green-700 px-4 py-2 rounded-lg">{message}</div>}
        <div className="grid md:grid-cols-3 gap-4">
          <input
            type="search"
            placeholder="Search by property or guest"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="all">All statuses</option>
            {bookingStatuses.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
          <div className="text-sm text-gray-500 flex items-center">Use dashboard actions to resolve conflicts.</div>
        </div>

        {error && <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg">{error}</div>}

        {loadingData ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 text-[#dc143c] animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-sm text-gray-500">No bookings match the filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">Booking</th>
                  <th className="py-2 pr-4">Guest</th>
                  <th className="py-2 pr-4">Dates</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((booking) => (
                  <tr key={booking.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4">
                      <p className="font-semibold">#{booking.id}</p>
                      <p className="text-xs text-gray-500">{booking.propertyTitle || booking.propertyId}</p>
                    </td>
                    <td className="py-2 pr-4">{booking.guestName || "—"}</td>
                    <td className="py-2 pr-4">
                      <p>{booking.checkIn} → {booking.checkOut}</p>
                      <p className="text-xs text-gray-500">{booking.nights} nights</p>
                    </td>
                    <td className="py-2 pr-4">
                      <span className="px-2 py-1 rounded-full bg-gray-100 capitalize">{booking.status}</span>
                    </td>
                    <td className="py-2 pr-4">
                      <p>£{Number(booking.totalPrice || 0).toFixed(2)}</p>
                      <p className="text-xs text-gray-500">{booking.paymentStatus}</p>
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex gap-1">
                        {booking.status !== "confirmed" && (
                          <button
                            onClick={() => confirmUpdateBookingStatus(booking.id, "confirmed", booking.propertyTitle || `Property #${booking.propertyId}`, booking.guestName || "Guest")}
                            disabled={busy}
                            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                            title="Confirm booking"
                          >
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </button>
                        )}
                        {booking.status !== "completed" && (
                          <button
                            onClick={() => confirmUpdateBookingStatus(booking.id, "completed", booking.propertyTitle || `Property #${booking.propertyId}`, booking.guestName || "Guest")}
                            disabled={busy}
                            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                            title="Mark completed"
                          >
                            <RefreshCw className="w-4 h-4 text-blue-600" />
                          </button>
                        )}
                        {booking.status !== "cancelled" && (
                          <button
                            onClick={() => confirmUpdateBookingStatus(booking.id, "cancelled", booking.propertyTitle || `Property #${booking.propertyId}`, booking.guestName || "Guest")}
                            disabled={busy}
                            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                            title="Cancel booking"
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
