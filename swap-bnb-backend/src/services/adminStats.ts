import { getDatabase } from "../db/init.js"

export interface OverviewStats {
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

export interface TrendPoint {
  label: string
  bookings: number
  swaps: number
  revenue: number
  payouts: number
}

export interface PaginatedResult<T> {
  data: T[]
  page: number
  pageSize: number
  total: number
}

const DEFAULT_PAGE_SIZE = 25

const propertySortMap: Record<string, string> = {
  "createdAt": "p.createdAt",
  "price": "p.pricePerNight",
  "occupancy": "occupancy",
  "title": "p.title",
}

const userSortMap: Record<string, string> = {
  "createdAt": "u.createdAt",
  "name": "u.name",
  "role": "u.role",
  "activity": "activityScore",
}

const transactionSortMap: Record<string, string> = {
  "createdAt": "pay.createdAt",
  "amount": "pay.amount",
  "status": "pay.status",
}

const reviewSortMap: Record<string, string> = {
  "createdAt": "r.createdAt",
  "rating": "r.rating",
}

const monthFormatter = new Intl.DateTimeFormat("en", { month: "short" })

function sanitizeSort(sort: string | undefined, map: Record<string, string>, fallback: string) {
  if (!sort) return fallback
  const [field, directionRaw] = sort.split(":")
  const column = map[field]
  if (!column) return fallback
  const direction = directionRaw?.toLowerCase() === "asc" ? "ASC" : "DESC"
  return `${column} ${direction}`
}

function normalizePage(page?: number) {
  const parsed = Number(page) || 1
  return parsed < 1 ? 1 : parsed
}

function normalizePageSize(pageSize?: number) {
  const parsed = Number(pageSize) || DEFAULT_PAGE_SIZE
  return Math.min(Math.max(parsed, 5), 100)
}

export function getAdminOverview(): OverviewStats {
  const db = getDatabase()
  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE createdAt >= date('now', '-30 day')) AS newUsers30d,
        (SELECT COUNT(*) FROM users WHERE status = 'blocked') AS blockedUsers,
        (SELECT COUNT(*) FROM users WHERE role = 'host') AS hosts,
        (SELECT COUNT(*) FROM users WHERE role != 'admin') AS guests,
        (SELECT COUNT(*) FROM properties) AS properties,
        (SELECT COUNT(*) FROM properties WHERE active = 1) AS activeProperties,
        (SELECT COUNT(*) FROM properties WHERE active = 0) AS disabledProperties,
        (SELECT COUNT(*) FROM properties WHERE featured = 1) AS featuredProperties,
        (SELECT IFNULL(AVG(pricePerNight), 0) FROM properties) AS avgNightlyRate,
        (SELECT COUNT(*) FROM bookings) AS bookings,
        (SELECT COUNT(*) FROM bookings WHERE status = 'pending_payment') AS pendingBookings,
        (SELECT COUNT(*) FROM bookings WHERE status IN ('confirmed','completed')) AS confirmedBookings,
        (SELECT COUNT(*) FROM bookings WHERE status = 'cancelled') AS cancelledBookings,
        (SELECT IFNULL(SUM(totalPrice), 0) FROM bookings WHERE status IN ('confirmed','completed')) AS revenue,
        (SELECT IFNULL(AVG(totalPrice / NULLIF(nights,0)), 0) FROM bookings WHERE nights > 0) AS avgDailyRate,
        (SELECT COUNT(*) FROM swaps) AS swaps,
        (SELECT COUNT(*) FROM swaps WHERE status = 'completed') AS completedSwaps,
        (SELECT IFNULL(SUM(amount), 0) FROM payments WHERE paymentType != 'refund') AS payments,
        (SELECT IFNULL(SUM(amount), 0) FROM payments WHERE paymentType = 'refund') AS refunds,
        (SELECT COUNT(*) FROM reviews) AS reviews,
        (SELECT IFNULL(AVG(rating), 0) FROM reviews) AS avgRating
      `,
    )
    .get() as OverviewStats
  return stats
}

export function getAdminTrends(months = 6): TrendPoint[] {
  const db = getDatabase()
  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - (months - 1))
  const cutoffStr = cutoff.toISOString().slice(0, 10)

  const bookings = db
    .prepare(
      `SELECT strftime('%Y-%m', createdAt) as bucket,
              COUNT(*) as total,
              IFNULL(SUM(totalPrice), 0) as revenue
       FROM bookings
       WHERE createdAt >= ?
       GROUP BY bucket`,
    )
    .all(cutoffStr)

  const swaps = db
    .prepare(
      `SELECT strftime('%Y-%m', createdAt) as bucket, COUNT(*) as total
       FROM swaps
       WHERE createdAt >= ?
       GROUP BY bucket`,
    )
    .all(cutoffStr)

  const payouts = db
    .prepare(
      `SELECT strftime('%Y-%m', createdAt) as bucket,
              IFNULL(SUM(CASE WHEN paymentType = 'refund' THEN -amount ELSE amount END), 0) as volume
       FROM payments
       WHERE createdAt >= ?
       GROUP BY bucket`,
    )
    .all(cutoffStr)

  const map = new Map<string, TrendPoint>()
  const now = new Date()
  for (let i = months - 1; i >= 0; i--) {
    const temp = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const bucket = `${temp.getFullYear()}-${String(temp.getMonth() + 1).padStart(2, "0")}`
    map.set(bucket, {
      label: `${monthFormatter.format(temp)} ${temp.getFullYear()}`,
      bookings: 0,
      swaps: 0,
      revenue: 0,
      payouts: 0,
    })
  }

  bookings.forEach((row: any) => {
    const target = map.get(row.bucket)
    if (target) {
      target.bookings = Number(row.total) || 0
      target.revenue = Number(row.revenue) || 0
    }
  })

  swaps.forEach((row: any) => {
    const target = map.get(row.bucket)
    if (target) {
      target.swaps = Number(row.total) || 0
    }
  })

  payouts.forEach((row: any) => {
    const target = map.get(row.bucket)
    if (target) {
      target.payouts = Number(row.volume) || 0
    }
  })

  return Array.from(map.values())
}

export function getAdminListings(options: { page?: number; pageSize?: number; search?: string; status?: string; sort?: string } = {}): PaginatedResult<any> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search, status, sort } = options
  const db = getDatabase()
  const normalizedPage = normalizePage(page)
  const normalizedSize = normalizePageSize(pageSize)
  const offset = (normalizedPage - 1) * normalizedSize

  const filters: string[] = []
  const params: any[] = []

  if (search) {
    filters.push("(p.title LIKE ? OR p.country LIKE ? OR owner.name LIKE ?)")
    const term = `%${search}%`
    params.push(term, term, term)
  }

  if (status === "active") {
    filters.push("p.active = 1")
  } else if (status === "disabled") {
    filters.push("p.active = 0")
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : ""

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM properties p ${whereClause}`).get(...params) as { total: number }

  const sortClause = sanitizeSort(sort, propertySortMap, "p.createdAt DESC")

  const data = db
    .prepare(
      `SELECT p.*, owner.name as ownerName, owner.email as ownerEmail, owner.status as ownerStatus,
              IFNULL(b.bookingCount, 0) as bookingCount,
              IFNULL(b.bookedNights, 0) as bookedNights,
              CASE WHEN IFNULL(b.bookedNights, 0) = 0 THEN 0 ELSE ROUND((b.bookedNights / (30.0)) * 100, 1) END as occupancy
       FROM properties p
       LEFT JOIN users owner ON owner.id = p.userId
       LEFT JOIN (
          SELECT propertyId, COUNT(*) as bookingCount, IFNULL(SUM(nights), 0) as bookedNights
          FROM bookings
          WHERE status != 'cancelled'
          GROUP BY propertyId
       ) b ON b.propertyId = p.id
       ${whereClause}
       ORDER BY ${sortClause}
       LIMIT ? OFFSET ?`,
    )
    .all(...params, normalizedSize, offset)

  return {
    data,
    page: normalizedPage,
    pageSize: normalizedSize,
    total: totalRow?.total || 0,
  }
}

export function getAdminUsers(options: { page?: number; pageSize?: number; search?: string; role?: string; status?: string; sort?: string } = {}): PaginatedResult<any> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search, role, status, sort } = options
  const db = getDatabase()
  const normalizedPage = normalizePage(page)
  const normalizedSize = normalizePageSize(pageSize)
  const offset = (normalizedPage - 1) * normalizedSize

  const filters: string[] = ["u.role != 'admin'"]
  const params: any[] = []

  if (search) {
    filters.push("(u.name LIKE ? OR u.email LIKE ?)")
    const term = `%${search}%`
    params.push(term, term)
  }

  if (role) {
    filters.push("u.role = ?")
    params.push(role)
  }

  if (status) {
    filters.push("u.status = ?")
    params.push(status)
  }

  const whereClause = `WHERE ${filters.join(" AND ")}`

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM users u ${whereClause}`).get(...params) as { total: number }

  const sortClause = sanitizeSort(sort, userSortMap, "u.createdAt DESC")

  const data = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.createdAt, u.verified,
              IFNULL(propTotals.totalProperties, 0) as totalProperties,
              IFNULL(bookingTotals.totalBookings, 0) as totalBookings,
              IFNULL(reviewTotals.avgRating, 0) as avgRating,
              IFNULL(activity.activityScore, 0) as activityScore
       FROM users u
       LEFT JOIN (
         SELECT userId, COUNT(*) as totalProperties
         FROM properties
         GROUP BY userId
       ) propTotals ON propTotals.userId = u.id
       LEFT JOIN (
         SELECT guestId as userId, COUNT(*) as totalBookings
         FROM bookings
         GROUP BY guestId
       ) bookingTotals ON bookingTotals.userId = u.id
       LEFT JOIN (
         SELECT revieweeId as userId, AVG(rating) as avgRating
         FROM reviews
         GROUP BY revieweeId
       ) reviewTotals ON reviewTotals.userId = u.id
       LEFT JOIN (
         SELECT id as userId,
                (IFNULL((SELECT COUNT(*) FROM bookings WHERE guestId = users.id), 0) +
                 IFNULL((SELECT COUNT(*) FROM properties WHERE userId = users.id), 0)) as activityScore
         FROM users
       ) activity ON activity.userId = u.id
       ${whereClause}
       ORDER BY ${sortClause}
       LIMIT ? OFFSET ?`,
    )
    .all(...params, normalizedSize, offset)

  return {
    data,
    page: normalizedPage,
    pageSize: normalizedSize,
    total: totalRow?.total || 0,
  }
}

export function getAdminTransactions(options: { page?: number; pageSize?: number; search?: string; type?: string; sort?: string } = {}): PaginatedResult<any> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search, type, sort } = options
  const db = getDatabase()
  const normalizedPage = normalizePage(page)
  const normalizedSize = normalizePageSize(pageSize)
  const offset = (normalizedPage - 1) * normalizedSize

  const filters: string[] = []
  const params: any[] = []

  if (search) {
    filters.push("(pay.reference LIKE ? OR prop.title LIKE ? OR guest.name LIKE ? OR host.name LIKE ?)")
    const term = `%${search}%`
    params.push(term, term, term, term)
  }

  if (type) {
    filters.push("pay.paymentType = ?")
    params.push(type)
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : ""
  const sortClause = sanitizeSort(sort, transactionSortMap, "pay.createdAt DESC")

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM payments pay LEFT JOIN bookings b ON b.id = pay.bookingId LEFT JOIN properties prop ON prop.id = b.propertyId LEFT JOIN users guest ON guest.id = b.guestId LEFT JOIN users host ON host.id = b.hostId ${whereClause}`)
    .get(...params) as { total: number }

  const data = db
    .prepare(
      `SELECT pay.*, b.propertyId, b.guestId, b.hostId, b.status as bookingStatus,
              prop.title as propertyTitle,
              guest.name as guestName,
              host.name as hostName
       FROM payments pay
       LEFT JOIN bookings b ON b.id = pay.bookingId
       LEFT JOIN properties prop ON prop.id = b.propertyId
       LEFT JOIN users guest ON guest.id = b.guestId
       LEFT JOIN users host ON host.id = b.hostId
       ${whereClause}
       ORDER BY ${sortClause}
       LIMIT ? OFFSET ?`,
    )
    .all(...params, normalizedSize, offset)

  return {
    data,
    page: normalizedPage,
    pageSize: normalizedSize,
    total: totalRow?.total || 0,
  }
}

export function getAdminBookings(options: { page?: number; pageSize?: number; status?: string; search?: string } = {}): PaginatedResult<any> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, status, search } = options
  const db = getDatabase()
  const normalizedPage = normalizePage(page)
  const normalizedSize = normalizePageSize(pageSize)
  const offset = (normalizedPage - 1) * normalizedSize

  const filters: string[] = []
  const params: any[] = []

  if (status) {
    filters.push("b.status = ?")
    params.push(status)
  }

  if (search) {
    filters.push("(prop.title LIKE ? OR guest.name LIKE ? OR host.name LIKE ?)")
    const term = `%${search}%`
    params.push(term, term, term)
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : ""

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM bookings b LEFT JOIN properties prop ON prop.id = b.propertyId LEFT JOIN users guest ON guest.id = b.guestId LEFT JOIN users host ON host.id = b.hostId ${whereClause}`).get(...params) as { total: number }

  const data = db
    .prepare(
      `SELECT b.*, prop.title as propertyTitle, prop.country, guest.name as guestName, host.name as hostName
       FROM bookings b
       LEFT JOIN properties prop ON prop.id = b.propertyId
       LEFT JOIN users guest ON guest.id = b.guestId
       LEFT JOIN users host ON host.id = b.hostId
       ${whereClause}
       ORDER BY b.createdAt DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, normalizedSize, offset)

  return {
    data,
    page: normalizedPage,
    pageSize: normalizedSize,
    total: totalRow?.total || 0,
  }
}

export function getAdminSwaps(options: { page?: number; pageSize?: number; status?: string } = {}): PaginatedResult<any> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, status } = options
  const db = getDatabase()
  const normalizedPage = normalizePage(page)
  const normalizedSize = normalizePageSize(pageSize)
  const offset = (normalizedPage - 1) * normalizedSize

  const filters: string[] = []
  const params: any[] = []

  if (status) {
    filters.push("s.status = ?")
    params.push(status)
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : ""

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM swaps s ${whereClause}`).get(...params) as { total: number }

  const data = db
    .prepare(
      `SELECT s.*, p1.title as proposerTitle, p2.title as targetTitle,
              u1.name as proposerName, u2.name as targetName
       FROM swaps s
       LEFT JOIN properties p1 ON p1.id = s.proposer_property_id
       LEFT JOIN properties p2 ON p2.id = s.target_property_id
       LEFT JOIN users u1 ON u1.id = s.proposer_user_id
       LEFT JOIN users u2 ON u2.id = s.target_user_id
       ${whereClause}
       ORDER BY s.createdAt DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, normalizedSize, offset)

  return {
    data,
    page: normalizedPage,
    pageSize: normalizedSize,
    total: totalRow?.total || 0,
  }
}

export function getAdminReviews(options: { page?: number; pageSize?: number; search?: string; rating?: number; sort?: string } = {}): PaginatedResult<any> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search, rating, sort } = options
  const db = getDatabase()
  const normalizedPage = normalizePage(page)
  const normalizedSize = normalizePageSize(pageSize)
  const offset = (normalizedPage - 1) * normalizedSize

  const filters: string[] = []
  const params: any[] = []

  if (search) {
    filters.push("(rev.name LIKE ? OR reviewee.name LIKE ? OR prop.title LIKE ?)")
    const term = `%${search}%`
    params.push(term, term, term)
  }

  if (rating) {
    filters.push("r.rating = ?")
    params.push(rating)
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : ""
  const sortClause = sanitizeSort(sort, reviewSortMap, "r.createdAt DESC")

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM reviews r
       LEFT JOIN users rev ON rev.id = r.reviewerId
       LEFT JOIN users reviewee ON reviewee.id = r.revieweeId
       LEFT JOIN properties prop ON prop.id = r.propertyId
       ${whereClause}`,
    )
    .get(...params) as { total: number }

  const data = db
    .prepare(
      `SELECT r.*, rev.name as reviewerName, rev.email as reviewerEmail,
              reviewee.name as revieweeName,
              prop.title as propertyTitle
       FROM reviews r
       LEFT JOIN users rev ON rev.id = r.reviewerId
       LEFT JOIN users reviewee ON reviewee.id = r.revieweeId
       LEFT JOIN properties prop ON prop.id = r.propertyId
       ${whereClause}
       ORDER BY ${sortClause}
       LIMIT ? OFFSET ?`,
    )
    .all(...params, normalizedSize, offset)

  return {
    data,
    page: normalizedPage,
    pageSize: normalizedSize,
    total: totalRow?.total || 0,
  }
}
