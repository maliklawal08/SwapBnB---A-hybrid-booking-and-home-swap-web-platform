import { api } from "./api"

export interface AdminOverview {
  users: number
  newUsers30d: number
  blockedUsers: number
  hosts: number
  guests: number
  properties: number
  activeProperties: number
  disabledProperties: number
  featuredProperties: number
  avgNightlyRate: number
  bookings: number
  pendingBookings: number
  confirmedBookings: number
  cancelledBookings: number
  revenue: number
  avgDailyRate: number
  swaps: number
  completedSwaps: number
  payments: number
  refunds: number
  reviews: number
  avgRating: number
}

export interface AdminTrendPoint {
  label: string
  bookings: number
  swaps: number
  revenue: number
  payouts: number
}

export interface PaginatedResponse<T> {
  data: T[]
  page: number
  pageSize: number
  total: number
}

const toQuery = (params: Record<string, unknown>) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&")

export const adminApi = {
  async getOverview() {
    const res = await api.get<{ stats: AdminOverview }>("/admin/stats/overview")
    return res.data.stats
  },
  async getLegacyOverview() {
    const res = await api.get<AdminOverview>("/admin/overview")
    return res.data
  },
  async getTrends(months = 6) {
    const res = await api.get<{ trends: AdminTrendPoint[] }>(`/admin/stats/trends?months=${months}`)
    return res.data.trends
  },
  async getConflicts() {
    const res = await api.get<{ bookings: any[] }>("/admin/conflicts")
    return res.data.bookings || []
  },
  async getListings(params: { page?: number; pageSize?: number; search?: string; status?: string; sort?: string } = {}) {
    const query = toQuery(params)
    const res = await api.get<PaginatedResponse<any>>(`/admin/listings${query ? `?${query}` : ""}`)
    return res.data
  },
  async getUsers(params: { page?: number; pageSize?: number; search?: string; role?: string; status?: string; sort?: string } = {}) {
    const query = toQuery(params)
    const res = await api.get<PaginatedResponse<any>>(`/admin/users${query ? `?${query}` : ""}`)
    return res.data
  },
  async getTransactions(params: { page?: number; pageSize?: number; search?: string; type?: string; sort?: string } = {}) {
    const query = toQuery(params)
    const res = await api.get<PaginatedResponse<any>>(`/admin/transactions${query ? `?${query}` : ""}`)
    return res.data
  },
  async getBookings(params: { page?: number; pageSize?: number; search?: string; status?: string } = {}) {
    const query = toQuery(params)
    const res = await api.get<PaginatedResponse<any>>(`/admin/bookings${query ? `?${query}` : ""}`)
    return res.data
  },
  async getSwaps(params: { page?: number; pageSize?: number; status?: string } = {}) {
    const query = toQuery(params)
    const res = await api.get<PaginatedResponse<any>>(`/admin/swaps${query ? `?${query}` : ""}`)
    return res.data
  },
  async getReviews(params: { page?: number; pageSize?: number; search?: string; rating?: number; sort?: string } = {}) {
    const query = toQuery(params)
    const res = await api.get<PaginatedResponse<any>>(`/admin/reviews${query ? `?${query}` : ""}`)
    return res.data
  },
}
