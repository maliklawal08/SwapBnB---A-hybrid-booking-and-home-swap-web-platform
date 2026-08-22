import { useEffect, useState } from "react"
import { Loader2, Ban, CheckCircle, Trash2 } from "lucide-react"
import { useAdminGate } from "../hooks/useAdminGate"
import { adminApi } from "../services/admin"
import { api } from "../services/api"
import AdminTabs from "../components/AdminTabs"
import AdminPagination from "../components/AdminPagination"
import ConfirmDialog from "../components/ConfirmDialog"

export default function AdminUsersPage() {
  const { ready, loading } = useAdminGate()
  const [records, setRecords] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 12
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("all")
  const [status, setStatus] = useState("all")
  const [sort, setSort] = useState("activity:desc")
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
        const res = await adminApi.getUsers({
          page,
          pageSize,
          search: search || undefined,
          role: role === "all" ? undefined : role,
          status: status === "all" ? undefined : status,
          sort,
        })
        setRecords(res.data)
        setTotal(res.total)
      } catch (err: any) {
        console.error(err)
        setError(err?.response?.data?.error || "Failed to load users")
      } finally {
        setLoadingData(false)
      }
    }
    load()
  }, [ready, page, pageSize, search, role, status, sort])

  const toggleUserStatus = async (userId: number, currentStatus: string) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.put(`/admin/users/${userId}/block`, { blocked: currentStatus !== "blocked" })
      setMessage(`User ${currentStatus === "blocked" ? "unblocked" : "blocked"} successfully`)
      const res = await adminApi.getUsers({ page, pageSize, search: search || undefined, role: role === "all" ? undefined : role, status: status === "all" ? undefined : status, sort })
      setRecords(res.data)
      setTotal(res.total)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to update user")
    } finally {
      setBusy(false)
    }
  }

  const deleteUser = async (userId: number) => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.delete(`/admin/users/${userId}`)
      setMessage("User deleted")
      const res = await adminApi.getUsers({ page, pageSize, search: search || undefined, role: role === "all" ? undefined : role, status: status === "all" ? undefined : status, sort })
      setRecords(res.data)
      setTotal(res.total)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to delete user")
    } finally {
      setBusy(false)
    }
  }

  const confirmToggleUser = (userId: number, currentStatus: string) => {
    const action = currentStatus === "blocked" ? "unblock" : "block"
    setConfirmDialog({
      open: true,
      action: () => {
        toggleUserStatus(userId, currentStatus)
        setConfirmDialog({ ...confirmDialog, open: false })
      },
      title: `${action === "block" ? "Block" : "Unblock"} User`,
      message: `Are you sure you want to ${action} this user? ${action === "block" ? "They will lose access to the platform." : "They will regain access to the platform."}`
    })
  }

  const confirmDeleteUser = (userId: number, userName: string) => {
    setConfirmDialog({
      open: true,
      action: () => {
        deleteUser(userId)
        setConfirmDialog({ ...confirmDialog, open: false })
      },
      title: "Delete User",
      message: `Are you sure you want to permanently delete ${userName}? This action cannot be undone and will remove all their data.`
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
          <h1 className="text-3xl font-bold">User directory</h1>
        </div>
        <AdminTabs />
      </header>

      <section className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        {message && <div className="bg-green-50 text-green-700 px-4 py-2 rounded-lg">{message}</div>}
        <div className="grid md:grid-cols-4 gap-4">
          <input
            type="search"
            placeholder="Search by name/email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          />
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="all">All roles</option>
            <option value="host">Hosts</option>
            <option value="guest">Guests</option>
          </select>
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
            <option value="blocked">Blocked</option>
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="activity:desc">Most active</option>
            <option value="name:asc">Name A-Z</option>
            <option value="createdAt:desc">Newest</option>
            <option value="role:asc">Role</option>
          </select>
        </div>

        {error && <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg">{error}</div>}

        {loadingData ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 text-[#dc143c] animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-sm text-gray-500">No users match the filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Bookings</th>
                  <th className="py-2 pr-4">Listings</th>
                  <th className="py-2 pr-4">Rating</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((user) => (
                  <tr key={user.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4">
                      <p className="font-semibold">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </td>
                    <td className="py-2 pr-4 capitalize">{user.role}</td>
                    <td className="py-2 pr-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${user.status === "blocked" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="py-2 pr-4">{user.totalBookings || 0}</td>
                    <td className="py-2 pr-4">{user.totalProperties || 0}</td>
                    <td className="py-2 pr-4">{user.avgRating ? Number(user.avgRating).toFixed(1) : "—"}</td>
                    <td className="py-2 pr-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => confirmToggleUser(user.id, user.status)}
                          disabled={busy}
                          className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                          title={user.status === "blocked" ? "Unblock user" : "Block user"}
                        >
                          {user.status === "blocked" ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Ban className="w-4 h-4 text-red-600" />}
                        </button>
                        <button
                          onClick={() => confirmDeleteUser(user.id, user.name)}
                          disabled={busy}
                          className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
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
