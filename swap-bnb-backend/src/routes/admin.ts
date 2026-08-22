import { Router } from "express"
import { authenticate, requireAdmin, type AuthRequest } from "../middleware/auth.js"
import { getDatabase } from "../db/init.js"
import {
  getAdminOverview,
  getAdminTrends,
  getAdminListings,
  getAdminUsers,
  getAdminTransactions,
  getAdminBookings,
  getAdminSwaps,
  getAdminReviews,
} from "../services/adminStats.js"

const router = Router()

router.use(authenticate, requireAdmin)

const parseNumber = (value: unknown) => {
  if (value === undefined || value === null) return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? undefined : parsed
}

router.get("/overview", (req: AuthRequest, res) => {
  try {
    const stats = getAdminOverview()
    res.json(stats)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load overview" })
  }
})

router.get("/stats/overview", (req: AuthRequest, res) => {
  try {
    const stats = getAdminOverview()
    res.json({ stats })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load stats" })
  }
})

router.get("/stats/trends", (req: AuthRequest, res) => {
  try {
    const months = parseNumber(req.query.months) || 6
    const trends = getAdminTrends(months)
    res.json({ trends })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load trends" })
  }
})

router.get("/conflicts", (req: AuthRequest, res) => {
  try {
    const db = getDatabase()
    const bookings = db
      .prepare(
        `SELECT b.*, p.title as propertyTitle, guest.name as guestName, host.name as hostName
         FROM bookings b
         JOIN properties p ON p.id = b.propertyId
         LEFT JOIN users guest ON guest.id = b.guestId
         LEFT JOIN users host ON host.id = b.hostId
         WHERE b.status IN ('pending_payment', 'cancelled') OR b.paymentStatus IN ('requires_payment', 'refunded')
         ORDER BY b.updatedAt DESC`,
      )
      .all()
    res.json({ bookings })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load conflicts" })
  }
})

router.get("/listings", (req: AuthRequest, res) => {
  try {
    const result = getAdminListings({
      page: parseNumber(req.query.page),
      pageSize: parseNumber(req.query.pageSize),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load listings" })
  }
})

router.get("/users", (req: AuthRequest, res) => {
  try {
    const result = getAdminUsers({
      page: parseNumber(req.query.page),
      pageSize: parseNumber(req.query.pageSize),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      role: typeof req.query.role === "string" ? req.query.role : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load users" })
  }
})

router.get("/transactions", (req: AuthRequest, res) => {
  try {
    const result = getAdminTransactions({
      page: parseNumber(req.query.page),
      pageSize: parseNumber(req.query.pageSize),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      type: typeof req.query.type === "string" ? req.query.type : undefined,
      sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load transactions" })
  }
})

router.get("/bookings", (req: AuthRequest, res) => {
  try {
    const result = getAdminBookings({
      page: parseNumber(req.query.page),
      pageSize: parseNumber(req.query.pageSize),
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      search: typeof req.query.search === "string" ? req.query.search : undefined,
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load bookings" })
  }
})

router.get("/swaps", (req: AuthRequest, res) => {
  try {
    const result = getAdminSwaps({
      page: parseNumber(req.query.page),
      pageSize: parseNumber(req.query.pageSize),
      status: typeof req.query.status === "string" ? req.query.status : undefined,
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load swaps" })
  }
})

router.get("/reviews", (req: AuthRequest, res) => {
  try {
    const result = getAdminReviews({
      page: parseNumber(req.query.page),
      pageSize: parseNumber(req.query.pageSize),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      rating: parseNumber(req.query.rating),
      sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to load reviews" })
  }
})

router.put("/properties/:id/visibility", (req: AuthRequest, res) => {
  const { active } = req.body
  if (active === undefined) return res.status(400).json({ error: "active flag required" })
  try {
    const db = getDatabase()
    db.prepare("UPDATE properties SET active = ? WHERE id = ?").run(active ? 1 : 0, req.params.id)
    const property = db.prepare("SELECT * FROM properties WHERE id = ?").get(req.params.id)
    res.json(property)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to update property" })
  }
})

router.delete("/properties/:id", (req: AuthRequest, res) => {
  try {
    const db = getDatabase()
    db.prepare("DELETE FROM properties WHERE id = ?").run(req.params.id)
    res.json({ message: "Property removed" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to remove property" })
  }
})

router.put("/users/:id/block", (req: AuthRequest, res) => {
  const { blocked } = req.body
  try {
    const db = getDatabase()
    db.prepare("UPDATE users SET status = ? WHERE id = ?").run(blocked ? "blocked" : "active", req.params.id)
    const user = db.prepare("SELECT id, name, email, status FROM users WHERE id = ?").get(req.params.id)
    res.json(user)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to update user" })
  }
})

router.delete("/users/:id", (req: AuthRequest, res) => {
  try {
    const db = getDatabase()
    db.prepare("UPDATE users SET status = 'deleted', email = ('deleted-' || id || '@swapbnb.local') WHERE id = ?").run(req.params.id)
    res.json({ message: "User deleted" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to delete user" })
  }
})

router.post("/bookings/:id/refund", (req: AuthRequest, res) => {
  const { amount } = req.body
  if (!amount) return res.status(400).json({ error: "Refund amount required" })
  try {
    const db = getDatabase()
    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id)
    if (!booking) return res.status(404).json({ error: "Booking not found" })
    db.prepare(
      `INSERT INTO payments (bookingId, amount, paymentType, status, reference)
       VALUES (?, ?, 'refund', 'succeeded', ?)`,
    ).run(req.params.id, Number(amount), `ADMIN-REFUND-${Date.now()}`)
    db.prepare("UPDATE bookings SET paymentStatus = 'refunded', status = 'cancelled', updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(
      req.params.id,
    )
    const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to refund booking" })
  }
})

router.post("/bookings/:id/resolve", (req: AuthRequest, res) => {
  const { status, paymentStatus } = req.body
  if (!status) return res.status(400).json({ error: "status required" })
  try {
    const db = getDatabase()
    db.prepare("UPDATE bookings SET status = ?, paymentStatus = COALESCE(?, paymentStatus), updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(
      status,
      paymentStatus || null,
      req.params.id,
    )
    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id)
    res.json(booking)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Failed to resolve booking" })
  }
})

export default router
