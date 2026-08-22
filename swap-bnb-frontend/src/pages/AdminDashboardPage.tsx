import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, ArrowUpRight, BarChart3, Calendar, CreditCard, Home as HomeIcon, Loader2, PieChart, ShieldCheck, TrendingDown, TrendingUp, Users } from "lucide-react"
import { api } from "../services/api"
import { adminApi, type AdminOverview, type AdminTrendPoint } from "../services/admin"
import { useAdminGate } from "../hooks/useAdminGate"
import AdminTabs from "../components/AdminTabs"

interface ConflictBooking {
  id: number
  propertyId: number
  propertyTitle: string
  guestName: string
  hostName: string
  status: string
  paymentStatus: string
  totalPrice: number
}

export default function AdminDashboardPage() {
  const { ready, loading } = useAdminGate()
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [trends, setTrends] = useState<AdminTrendPoint[]>([])
  const [conflicts, setConflicts] = useState<ConflictBooking[]>([])
  const [bookings, setBookings] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [listings, setListings] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingData, setLoadingData] = useState(true)

  const [propertyAction, setPropertyAction] = useState({ id: "", active: true })
  const [userAction, setUserAction] = useState({ id: "", blocked: true })
  const [refundAction, setRefundAction] = useState({ id: "", amount: "" })

  useEffect(() => {
    if (!ready) return
    const load = async () => {
      setLoadingData(true)
      setError(null)
      try {
        const [stats, trendPoints, conflictRows, bookingRows, txnRows, listingRows, userRows] = await Promise.all([
          adminApi.getOverview().catch(() => adminApi.getLegacyOverview()),
          adminApi.getTrends(6),
          adminApi.getConflicts(),
          adminApi.getBookings({ pageSize: 5 }),
          adminApi.getTransactions({ pageSize: 5 }),
          adminApi.getListings({ pageSize: 4, sort: "occupancy:desc" }),
          adminApi.getUsers({ pageSize: 4, sort: "activity:desc" }),
        ])
        setOverview(stats)
        setTrends(trendPoints)
        setConflicts(conflictRows)
        setBookings(bookingRows.data)
        setTransactions(txnRows.data)
        setListings(listingRows.data)
        setUsers(userRows.data)
      } catch (err: any) {
        console.error(err)
        setError(err?.response?.data?.error || "Unable to load admin data")
      } finally {
        setLoadingData(false)
      }
    }
    load()
  }, [ready])

  const handleRequest = async (callback: () => Promise<any>, successMessage: string) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await callback()
      setMessage(successMessage)
      const [conflictRows, bookingRows, txnRows] = await Promise.all([
        adminApi.getConflicts(),
        adminApi.getBookings({ pageSize: 5 }),
        adminApi.getTransactions({ pageSize: 5 }),
      ])
      setConflicts(conflictRows)
      setBookings(bookingRows.data)
      setTransactions(txnRows.data)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Action failed")
    } finally {
      setBusy(false)
    }
  }

  const resolveBooking = (id: number, status: string) =>
    handleRequest(() => api.post(`/admin/bookings/${id}/resolve`, { status }), "Booking updated")

  const refundBooking = () => {
    if (!refundAction.id || !refundAction.amount) return
    handleRequest(
      () => api.post(`/admin/bookings/${refundAction.id}/refund`, { amount: Number(refundAction.amount) }),
      "Refund issued",
    )
  }

  const toggleProperty = () => {
    if (!propertyAction.id) return
    handleRequest(
      () => api.put(`/admin/properties/${propertyAction.id}/visibility`, { active: propertyAction.active }),
      "Property updated",
    )
  }

  const disableProperty = (id: number) =>
    handleRequest(() => api.delete(`/admin/properties/${id}`), "Property removed")

  const toggleUser = () => {
    if (!userAction.id) return
    handleRequest(
      () => api.put(`/admin/users/${userAction.id}/block`, { blocked: userAction.blocked }),
      "User status updated",
    )
  }

  const deleteUser = (id: string) => handleRequest(() => api.delete(`/admin/users/${id}`), "User deleted")

  const paymentSlices = useMemo(() => {
    if (!overview) return []
    const captured = Math.max(overview.payments, 0)
    const refunds = Math.abs(overview.refunds)
    const pending = overview.pendingBookings * (overview.avgDailyRate || 120)
    return [
      { label: "Captured", value: captured, color: "#16a34a" },
      { label: "Pending", value: pending, color: "#f97316" },
      { label: "Refunds", value: refunds, color: "#dc2626" },
    ]
  }, [overview])

  const listingSlices = useMemo(() => {
    if (!overview) return []
    return [
      { label: "Active", value: overview.activeProperties, color: "#2563eb" },
      { label: "Disabled", value: overview.disabledProperties, color: "#94a3b8" },
      { label: "Featured", value: overview.featuredProperties, color: "#facc15" },
    ]
  }, [overview])

  const trendBars = useMemo(() => trends.map((point) => ({ label: point.label, a: point.bookings, b: point.swaps })), [trends])
  const trendAreas = useMemo(() => trends.map((point) => ({ label: point.label, a: point.revenue, b: point.payouts })), [trends])

  if (!ready || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#dc143c] animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-gray-500">Administrator</p>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <ShieldCheck className="text-[#dc143c]" /> Command Center
            </h1>
          </div>
          <span className="text-sm text-gray-400">Role: Admin only</span>
        </div>
        <AdminTabs />
      </header>

      {message && <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg">{message}</div>}
      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg">{error}</div>}

      {loadingData ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 text-[#dc143c] animate-spin" />
        </div>
      ) : (
        <>
          {overview && (
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <StatCard label="Total users" value={overview.users} delta={formatDelta(overview.users, overview.newUsers30d)} icon={Users} accent />
              <StatCard label="Listings" value={overview.properties} sub={`${overview.activeProperties} active`} icon={HomeIcon} />
              <StatCard label="Bookings" value={overview.bookings} sub={`${overview.pendingBookings} pending`} icon={Calendar} />
              <StatCard label="Swaps" value={overview.swaps} sub={`${overview.completedSwaps} completed`} icon={BarChart3} />
              <StatCard label="Revenue" value={overview.revenue} prefix="£" sub={`ADR £${Math.round(overview.avgDailyRate || 0)}`} icon={CreditCard} />
              <StatCard label="Reviews" value={overview.reviews} sub={`Avg ${overview.avgRating?.toFixed(1)}` || "--"} icon={PieChart} />
            </section>
          )}

          <section className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <TrendingUp className="text-[#dc143c]" /> Bookings vs swaps
                </h2>
                <span className="text-sm text-gray-500">Last 6 months</span>
              </div>
              <StackedBarChart data={trendBars} />
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <TrendingDown className="text-[#dc143c]" /> Revenue vs payouts
                </h2>
                <span className="text-sm text-gray-500">USD</span>
              </div>
              <AreaChart data={trendAreas} />
            </div>
          </section>

          <section className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <ChartLegend title="Payment health" slices={paymentSlices} />
              <DonutChart slices={paymentSlices} />
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <ChartLegend title="Listing status" slices={listingSlices} />
              <DonutChart slices={listingSlices} />
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ArrowUpRight className="text-[#dc143c]" />
                <h2 className="text-xl font-semibold">Signals</h2>
              </div>
              <ul className="text-sm text-gray-600 space-y-3">
                <li>New users (30d): <strong>{overview?.newUsers30d ?? 0}</strong></li>
                <li>Blocked users: <strong>{overview?.blockedUsers ?? 0}</strong></li>
                <li>Average nightly: <strong>${Math.round(overview?.avgNightlyRate || 0)}</strong></li>
                <li>Refund volume: <strong>${Math.round(Math.abs(overview?.refunds || 0))}</strong></li>
              </ul>
            </div>
          </section>

          <section className="grid lg:grid-cols-2 gap-6">
            <DashboardTable
              title="Recent bookings"
              columns={["Property", "Guest", "Status", "Total"]}
              rows={bookings.map((row) => [
                row.propertyTitle || row.propertyId,
                row.guestName || "—",
                row.status,
                `$${Number(row.totalPrice || 0).toFixed(0)}`,
              ])}
              empty="No bookings yet"
            />
            <DashboardTable
              title="Latest transactions"
              columns={["Reference", "Type", "Amount", "Status"]}
              rows={transactions.map((row) => [
                row.reference || `#${row.id}`,
                row.paymentType,
                `$${Number(row.amount || 0).toFixed(2)}`,
                row.status,
              ])}
              empty="No payments captured"
            />
          </section>

          <section className="grid lg:grid-cols-2 gap-6">
            <DashboardTable
              title="Top listings"
              columns={["Title", "Owner", "Occupancy", "Status"]}
              rows={listings.map((row) => [
                row.title,
                row.ownerName || "—",
                `${row.occupancy || 0}%`,
                row.active ? "Active" : "Disabled",
              ])}
              empty="No listings"
            />
            <DashboardTable
              title="Power users"
              columns={["Name", "Role", "Bookings", "Properties"]}
              rows={users.map((row) => [
                row.name,
                row.role,
                row.totalBookings || 0,
                row.totalProperties || 0,
              ])}
              empty="No users"
            />
          </section>

          <section className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="text-amber-500" />
                <h2 className="text-xl font-semibold">Open conflicts & payouts</h2>
              </div>
              {conflicts.length === 0 ? (
                <p className="text-gray-500">No conflicts right now.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500">
                        <th className="py-2">Booking</th>
                        <th className="py-2">Guests</th>
                        <th className="py-2">Payment</th>
                        <th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conflicts.map((booking) => (
                        <tr key={booking.id} className="border-t border-gray-100">
                          <td className="py-3">
                            <p className="font-semibold">#{booking.id}</p>
                            <p className="text-gray-500 text-xs">{booking.propertyTitle}</p>
                            <p className="text-gray-500 text-xs">{booking.status}</p>
                          </td>
                          <td className="py-3">
                            <p className="text-sm">{booking.guestName || "—"}</p>
                            <p className="text-xs text-gray-500">vs {booking.hostName || "—"}</p>
                          </td>
                          <td className="py-3 text-sm">
                            <p className="font-semibold">${booking.totalPrice?.toFixed(2) || 0}</p>
                            <p className="text-xs text-gray-500">{booking.paymentStatus}</p>
                          </td>
                          <td className="py-3 space-y-1">
                            <button onClick={() => resolveBooking(booking.id, "confirmed")} className="px-3 py-1 text-xs rounded-full bg-green-100 text-green-700" disabled={busy}>
                              Confirm stay
                            </button>
                            <button onClick={() => resolveBooking(booking.id, "completed")} className="px-3 py-1 text-xs rounded-full bg-blue-100 text-blue-700" disabled={busy}>
                              Mark completed
                            </button>
                            <button onClick={() => resolveBooking(booking.id, "cancelled")} className="px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-700" disabled={busy}>
                              Cancel booking
                            </button>
                            <button onClick={() => disableProperty(booking.propertyId)} className="px-3 py-1 text-xs rounded-full bg-red-50 text-red-700 flex items-center gap-1" disabled={busy}>
                              Disable listing
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
              <h2 className="text-xl font-semibold">Recent admin actions</h2>
              {(conflicts.slice(0, 4).length ? conflicts.slice(0, 4) : [
                { id: 0, propertyTitle: "Everything is calm", paymentStatus: "paid", status: "healthy" },
              ]).map((item) => (
                <div key={`${item.id}-${item.propertyTitle}`} className="border border-gray-100 rounded-xl p-3">
                  <p className="font-semibold text-sm">#{item.id} {item.propertyTitle}</p>
                  <p className="text-xs text-gray-500">Payment: {item.paymentStatus}</p>
                  <p className="text-xs text-gray-400">Status: {item.status}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid md:grid-cols-3 gap-6">
            <ActionCard
              title="Toggle listing"
              description="Disable spam listings or bring them back."
              onSubmit={toggleProperty}
              busy={busy}
            >
              <input
                type="number"
                placeholder="Property ID"
                value={propertyAction.id}
                onChange={(e) => setPropertyAction((prev) => ({ ...prev, id: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2"
              />
              <label className="flex items-center gap-2 text-sm mt-3">
                <input
                  type="checkbox"
                  checked={propertyAction.active}
                  onChange={(e) => setPropertyAction((prev) => ({ ...prev, active: e.target.checked }))}
                />
                Active
              </label>
            </ActionCard>

            <ActionCard title="Block / unblock user" description="Keep the community safe." onSubmit={toggleUser} busy={busy}>
              <input
                type="number"
                placeholder="User ID"
                value={userAction.id}
                onChange={(e) => setUserAction((prev) => ({ ...prev, id: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2"
              />
              <label className="flex items-center gap-2 text-sm mt-3">
                <input
                  type="checkbox"
                  checked={userAction.blocked}
                  onChange={(e) => setUserAction((prev) => ({ ...prev, blocked: e.target.checked }))}
                />
                Blocked
              </label>
              {userAction.id && (
                <button
                  type="button"
                  onClick={() => deleteUser(userAction.id)}
                  className="mt-4 text-xs text-red-600 underline"
                >
                  Permanently delete user
                </button>
              )}
            </ActionCard>

            <ActionCard title="Return deposit" description="Issue refunds when a host cancels." onSubmit={refundBooking} busy={busy}>
              <input
                type="number"
                placeholder="Booking ID"
                value={refundAction.id}
                onChange={(e) => setRefundAction((prev) => ({ ...prev, id: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2"
              />
              <input
                type="number"
                placeholder="Amount"
                value={refundAction.amount}
                onChange={(e) => setRefundAction((prev) => ({ ...prev, amount: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2 mt-3"
              />
            </ActionCard>
          </section>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, sub, delta, icon: Icon, prefix, accent }: { label: string; value: number; sub?: string; delta?: string; icon?: React.ComponentType<any>; prefix?: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 border border-gray-100 ${accent ? "bg-red-50" : "bg-white shadow-sm"}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-3xl font-bold">{prefix}{formatNumber(value)}</p>
          {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
        </div>
        {Icon && <Icon className={`w-8 h-8 ${accent ? "text-red-600" : "text-[#dc143c]"}`} />}
      </div>
      {delta && <p className="text-xs mt-2 text-gray-500">{delta}</p>}
    </div>
  )
}

function ChartLegend({ title, slices }: { title: string; slices: { label: string; value: number; color: string }[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  return (
    <div className="mb-4">
      <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
        <PieChart className="text-[#dc143c]" /> {title}
      </h2>
      <ul className="space-y-1 text-sm text-gray-600">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: slice.color }} />
              {slice.label}
            </span>
            <span>{total ? `${Math.round((slice.value / total) * 100)}%` : "0%"}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DonutChart({ slices }: { slices: { label: string; value: number; color: string }[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  let cumulative = 0
  const segments = slices.map((slice) => {
    const start = total ? (cumulative / total) * 100 : 0
    cumulative += slice.value
    const end = total ? (cumulative / total) * 100 : 0
    return { ...slice, start, end }
  })

  return (
    <div className="relative w-full flex items-center justify-center">
      <svg viewBox="0 0 42 42" className="w-40 h-40">
        {segments.map((segment, idx) => (
          <circle
            key={segment.label}
            r="15.9155"
            cx="21"
            cy="21"
            fill="transparent"
            stroke={segment.color}
            strokeWidth="6"
            strokeDasharray={total ? `${segment.end - segment.start} ${100 - (segment.end - segment.start)}` : "0 100"}
            strokeDashoffset={idx === 0 ? 25 : 25 - segment.start}
          />
        ))}
      </svg>
      <div className="absolute text-center">
        <p className="text-sm text-gray-500">Total</p>
        <p className="text-lg font-semibold">${formatNumber(Math.round(total))}</p>
      </div>
    </div>
  )
}

function StackedBarChart({ data }: { data: { label: string; a: number; b: number }[] }) {
  const maxValue = Math.max(...data.map((point) => point.a + point.b), 1)
  return (
    <div className="space-y-4">
      {data.map((point) => {
        const total = point.a + point.b
        const aWidth = total ? (point.a / total) * 100 : 0
        return (
          <div key={point.label}>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>{point.label}</span>
              <span>{total} stays</span>
            </div>
            <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full flex" style={{ width: `${(total / maxValue) * 100}%` }}>
                <div className="h-full bg-[#dc143c]" style={{ width: `${aWidth}%` }} />
                <div className="h-full bg-red-200" style={{ width: `${100 - aWidth}%` }} />
              </div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Bookings {point.a}</span>
              <span>Swaps {point.b}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function AreaChart({ data }: { data: { label: string; a: number; b: number }[] }) {
  const maxValue = Math.max(...data.flatMap((point) => [point.a, point.b]), 1)
  const pointsA = data
    .map((point, idx) => {
      const x = (idx / Math.max(data.length - 1, 1)) * 100
      const y = 100 - (point.a / maxValue) * 100
      return `${x},${y}`
    })
    .join(" ")
  const pointsB = data
    .map((point, idx) => {
      const x = (idx / Math.max(data.length - 1, 1)) * 100
      const y = 100 - (point.b / maxValue) * 100
      return `${x},${y}`
    })
    .join(" ")

  return (
    <div className="h-48">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <polyline fill="none" stroke="#dc143c" strokeWidth="2" points={pointsA} />
        <polyline fill="none" stroke="#fca5a5" strokeWidth="2" points={pointsB} />
      </svg>
      <div className="flex justify-between text-xs text-gray-500 mt-2">
        <span>Revenue trend</span>
        <span>Payouts trend</span>
      </div>
    </div>
  )
}

function DashboardTable({ title, columns, rows, empty }: { title: string; columns: string[]; rows: (string | number)[][]; empty: string }) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                {columns.map((column) => (
                  <th key={column} className="py-2 pr-4">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx} className="border-t border-gray-100">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="py-2 pr-4 text-gray-700">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ActionCard({ title, description, children, onSubmit, busy }: any) {
  return (
    <form
      className="bg-white rounded-2xl shadow-lg p-5 space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-sm text-gray-500">{description}</p>
      {children}
      <button
        type="submit"
        disabled={busy}
        className="w-full bg-[#dc143c] text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-70"
      >
        {busy ? "Working..." : "Apply"}
      </button>
    </form>
  )
}

function formatDelta(value: number, baseline?: number) {
  const reference = baseline && baseline > 0 ? baseline : Math.max(1, value * 0.85)
  const delta = ((value - reference) / reference) * 100
  const formatted = `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%`
  return `${formatted} vs last period`
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
}
