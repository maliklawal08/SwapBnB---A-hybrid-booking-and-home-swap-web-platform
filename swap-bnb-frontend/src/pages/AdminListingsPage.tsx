import { useEffect, useState } from "react"
import { Loader2, Eye, EyeOff, Trash2 } from "lucide-react"
import { useAdminGate } from "../hooks/useAdminGate"
import { adminApi } from "../services/admin"
import { api } from "../services/api"
import AdminTabs from "../components/AdminTabs"
import AdminPagination from "../components/AdminPagination"
import ConfirmDialog from "../components/ConfirmDialog"

export default function AdminListingsPage() {
  const { ready, loading } = useAdminGate()
  const [records, setRecords] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 10
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [sort, setSort] = useState("occupancy:desc")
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
        const res = await adminApi.getListings({
          page,
          pageSize,
          search: search || undefined,
          status: status === "all" ? undefined : status,
          sort,
        })
        setRecords(res.data)
        setTotal(res.total)
      } catch (err: any) {
        console.error(err)
        setError(err?.response?.data?.error || "Failed to load listings")
      } finally {
        setLoadingData(false)
      }
    }
    load()
  }, [ready, page, pageSize, search, status, sort])

  const toggleVisibility = async (propertyId: number, currentActive: boolean) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.put(`/admin/properties/${propertyId}/visibility`, { active: !currentActive })
      setMessage(`Listing ${currentActive ? "disabled" : "enabled"}`)
      const res = await adminApi.getListings({ page, pageSize, search: search || undefined, status: status === "all" ? undefined : status, sort })
      setRecords(res.data)
      setTotal(res.total)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to update listing")
    } finally {
      setBusy(false)
    }
  }

  const deleteListing = async (propertyId: number) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.delete(`/admin/properties/${propertyId}`)
      setMessage("Listing deleted")
      const res = await adminApi.getListings({ page, pageSize, search: search || undefined, status: status === "all" ? undefined : status, sort })
      setRecords(res.data)
      setTotal(res.total)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to delete listing")
    } finally {
      setBusy(false)
    }
  }

  const confirmToggleVisibility = (propertyId: number, currentActive: boolean, title: string) => {
    const action = currentActive ? "disable" : "enable"
    setConfirmDialog({
      open: true,
      action: () => {
        toggleVisibility(propertyId, currentActive)
        setConfirmDialog({ ...confirmDialog, open: false })
      },
      title: `${action === "disable" ? "Disable" : "Enable"} Listing`,
      message: `Are you sure you want to ${action} "${title}"? ${action === "disable" ? "It will no longer be visible to users." : "It will be visible to users again."}`
    })
  }

  const confirmDeleteListing = (propertyId: number, title: string) => {
    setConfirmDialog({
      open: true,
      action: () => {
        deleteListing(propertyId)
        setConfirmDialog({ ...confirmDialog, open: false })
      },
      title: "Delete Listing",
      message: `Are you sure you want to permanently delete "${title}"? This action cannot be undone and will remove all associated data.`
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
          <h1 className="text-3xl font-bold">Listings catalog</h1>
        </div>
        <AdminTabs />
      </header>

      <section className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        {message && <div className="bg-green-50 text-green-700 px-4 py-2 rounded-lg">{message}</div>}
        <div className="grid md:grid-cols-3 gap-4">
          <input
            type="search"
            placeholder="Search by title, owner, location"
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
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="occupancy:desc">Occupancy</option>
            <option value="price:desc">Price high-low</option>
            <option value="price:asc">Price low-high</option>
            <option value="createdAt:desc">Newest</option>
            <option value="title:asc">Title A-Z</option>
          </select>
        </div>

        {error && <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg">{error}</div>}

        {loadingData ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 text-[#dc143c] animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-sm text-gray-500">No listings match the filters.</p>
        ) : (
          <div className="divide-y">
            {records.map((listing) => (
              <div key={listing.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  {listing.image ? (
                    <img src={listing.image} alt={listing.title} className="w-16 h-16 rounded-xl object-cover" />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">N/A</div>
                  )}
                  <div>
                    <p className="font-semibold">{listing.title}</p>
                    <p className="text-sm text-gray-500">{listing.country}, {listing.state}</p>
                    <p className="text-xs text-gray-400">Owner: {listing.ownerName || "Unknown"} · £{listing.pricePerNight}/night</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-3 text-sm">
                    <span className="px-3 py-1 rounded-full bg-gray-100">Occupancy {listing.occupancy || 0}%</span>
                    <span className={`px-3 py-1 rounded-full ${listing.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {listing.active ? "Active" : "Disabled"}
                    </span>
                    {listing.featured ? <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700">Featured</span> : null}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => confirmToggleVisibility(listing.id, listing.active, listing.title)}
                      disabled={busy}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                      title={listing.active ? "Disable listing" : "Enable listing"}
                    >
                      {listing.active ? <EyeOff className="w-4 h-4 text-gray-600" /> : <Eye className="w-4 h-4 text-green-600" />}
                    </button>
                    <button
                      onClick={() => confirmDeleteListing(listing.id, listing.title)}
                      disabled={busy}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                      title="Delete listing"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
