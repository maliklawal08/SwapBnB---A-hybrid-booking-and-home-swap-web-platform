import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { useAdminGate } from "../hooks/useAdminGate"
import { adminApi } from "../services/admin"
import AdminTabs from "../components/AdminTabs"
import AdminPagination from "../components/AdminPagination"

const paymentTypes = ["full", "deposit", "refund"]

export default function AdminTransactionsPage() {
  const { ready, loading } = useAdminGate()
  const [records, setRecords] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 12
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [type, setType] = useState("all")
  const [sort, setSort] = useState("createdAt:desc")
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ready) return
    const load = async () => {
      setLoadingData(true)
      setError(null)
      try {
        const res = await adminApi.getTransactions({
          page,
          pageSize,
          search: search || undefined,
          type: type === "all" ? undefined : type,
          sort,
        })
        setRecords(res.data)
        setTotal(res.total)
      } catch (err: any) {
        console.error(err)
        setError(err?.response?.data?.error || "Failed to load transactions")
      } finally {
        setLoadingData(false)
      }
    }
    load()
  }, [ready, page, pageSize, search, type, sort])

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
          <h1 className="text-3xl font-bold">Transactions ledger</h1>
        </div>
        <AdminTabs />
      </header>

      <section className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <input
            type="search"
            placeholder="Search by reference/property"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          />
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="all">All types</option>
            {paymentTypes.map((kind) => (
              <option key={kind} value={kind}>{kind}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
            className="border rounded-lg px-3 py-2"
          >
            <option value="createdAt:desc">Newest</option>
            <option value="amount:desc">Amount high-low</option>
            <option value="amount:asc">Amount low-high</option>
          </select>
        </div>

        {error && <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg">{error}</div>}

        {loadingData ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 text-[#dc143c] animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-sm text-gray-500">No transactions found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Booking</th>
                  <th className="py-2 pr-4">Guest</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((txn) => (
                  <tr key={txn.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4">
                      <p className="font-semibold">{txn.reference || `TX-${txn.id}`}</p>
                      <p className="text-xs text-gray-500">{new Date(txn.createdAt).toLocaleDateString()}</p>
                    </td>
                    <td className="py-2 pr-4">#{txn.bookingId || "—"}</td>
                    <td className="py-2 pr-4">{txn.guestName || "—"}</td>
                    <td className="py-2 pr-4 capitalize">{txn.paymentType}</td>
                    <td className="py-2 pr-4 font-semibold">£{Number(txn.amount || 0).toFixed(2)}</td>
                    <td className="py-2 pr-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${txn.status === "succeeded" ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"}`}>
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination page={page} pageSize={pageSize} total={total} onChange={setPage} />
      </section>
    </div>
  )
}
