import { Router, type Response } from "express"
import { getDatabase } from "../db/init.js"
import { authenticate, requireAdmin, type AuthRequest } from "../middleware/auth.js"

const router = Router()

const SERVICE_FEE_RATE = 0.1

// Get user's bookings
router.get("/", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const bookings = db
      .prepare(`
        SELECT b.*, p.title, p.country, p.state, p.county, p.image,
               guest.name as guestName, host.name as hostName
        FROM bookings b
        JOIN properties p ON b.propertyId = p.id
        LEFT JOIN users guest ON guest.id = b.guestId
        LEFT JOIN users host ON host.id = b.hostId
        WHERE b.guestId = ? OR b.hostId = ?
        ORDER BY b.createdAt DESC
      `)
      .all(req.userId, req.userId)

    res.json({ bookings })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error fetching bookings" })
  }
})

const hasConflict = (
  db: ReturnType<typeof getDatabase>,
  propertyId: number,
  desiredCheckIn: string,
  desiredCheckOut: string,
) => {
  return db
    .prepare(
      `
        SELECT 1 FROM bookings
        WHERE propertyId = ?
          AND status != 'cancelled'
          AND (checkIn < ? AND checkOut > ?)
        LIMIT 1
      `,
    )
    .get(propertyId, desiredCheckOut, desiredCheckIn)
}

// Create booking request
router.post("/", authenticate, (req: AuthRequest, res: Response) => {
  const { propertyId, checkIn, checkOut, guests = 1, paymentType = "full", depositRate } = req.body

  if (!propertyId || !checkIn || !checkOut) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  try {
    const db = getDatabase()
    const property = db.prepare("SELECT * FROM properties WHERE id = ?").get(propertyId) as
      | { id: number; userId: number; pricePerNight: number; swapEnabled?: number }
      | undefined

    if (!property) {
      return res.status(404).json({ error: "Property not found" })
    }

    if (property.userId === req.userId) {
      return res.status(400).json({ error: "You cannot book your own property" })
    }

    if (hasConflict(db, propertyId, checkIn, checkOut)) {
      return res.status(400).json({ error: "Dates not available" })
    }

    const start = new Date(checkIn)
    const end = new Date(checkOut)
    const diff = end.getTime() - start.getTime()
    if (diff <= 0) {
      return res.status(400).json({ error: "Check-out must be after check-in" })
    }
    const nights = Math.ceil(diff / (1000 * 60 * 60 * 24))
    const nightlyTotal = nights * property.pricePerNight
    const serviceFee = nightlyTotal * SERVICE_FEE_RATE
    const totalPrice = nightlyTotal + serviceFee

    const normalizedPaymentType = paymentType === "deposit" ? "deposit" : "full"
    const depositPercentage = normalizedPaymentType === "deposit" ? Math.min(Math.max(Number(depositRate) || 0.2, 0.1), 0.5) : 1
    const depositAmount = Number((totalPrice * depositPercentage).toFixed(2))
    const balanceDue = Number((totalPrice - depositAmount).toFixed(2))

    const result = db
      .prepare(
        `
          INSERT INTO bookings (
            propertyId, guestId, hostId, checkIn, checkOut, guests, totalPrice, status,
            paymentStatus, paymentType, depositAmount, balanceDue, nights
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .run(
        propertyId,
        req.userId,
        property.userId,
        checkIn,
        checkOut,
        guests,
        totalPrice,
        "pending_payment",
        "requires_payment",
        normalizedPaymentType,
        depositAmount,
        balanceDue,
        nights,
      )

    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(result.lastInsertRowid)
    res.status(201).json({
      booking,
      payment: {
        amountDue: depositAmount,
        totalPrice,
        serviceFee,
        nights,
        paymentType: normalizedPaymentType,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error creating booking" })
  }
})

// Update booking status (guest/host/admin)
router.put("/:id/status", authenticate, (req: AuthRequest, res: Response) => {
  const { status } = req.body
  if (!status) return res.status(400).json({ error: "Status is required" })

  try {
    const db = getDatabase()
    const booking = db
      .prepare("SELECT * FROM bookings WHERE id = ?")
      .get(req.params.id) as any

    if (!booking) return res.status(404).json({ error: "Booking not found" })
    if (booking.guestId !== req.userId && booking.hostId !== req.userId && req.userRole !== "admin") {
      return res.status(403).json({ error: "Unauthorized" })
    }

    db.prepare("UPDATE bookings SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(status, req.params.id)
    const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error updating booking" })
  }
})

// Mark stay completed (host or admin)
router.post("/:id/complete", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id) as any
    if (!booking) return res.status(404).json({ error: "Booking not found" })
    if (booking.hostId !== req.userId && req.userRole !== "admin") {
      return res.status(403).json({ error: "Only hosts or admins can complete a booking" })
    }

    db.prepare(
      "UPDATE bookings SET status = 'completed', updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
    ).run(req.params.id)
    const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error completing booking" })
  }
})

// Admin resolve conflict shortcut
router.post("/:id/admin-resolve", authenticate, requireAdmin, (req: AuthRequest, res: Response) => {
  const { status, paymentStatus } = req.body
  if (!status) return res.status(400).json({ error: "Status required" })

  try {
    const db = getDatabase()
    db.prepare(
      `UPDATE bookings SET status = ?, paymentStatus = COALESCE(?, paymentStatus), updatedAt = CURRENT_TIMESTAMP WHERE id = ?`,
    ).run(status, paymentStatus || null, req.params.id)

    const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error resolving booking" })
  }
})

export default router
