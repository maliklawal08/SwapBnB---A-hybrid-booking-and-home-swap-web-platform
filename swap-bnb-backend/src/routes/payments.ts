import { Router, type Response } from "express"
import { createPaymentIntent } from "../payments.js"
import { type AuthRequest, authenticate, requireAdmin } from "../middleware/auth.js"
import { getDatabase } from "../db/init.js"

const router = Router()

router.post("/create-intent", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { amount, currency } = req.body
    if (!amount || amount <= 0) return res.status(400).json({ status: 400, message: "Invalid amount" })

    const intent = await createPaymentIntent(Math.round(amount * 100), currency || "usd", req.body.metadata || {})
    res.json({ clientSecret: intent.clientSecret, id: intent.id })
  } catch (error: any) {
    console.error(error)
    res.status(500).json({ status: 500, message: "Error creating payment intent" })
  }
})

// Mock checkout flow for local dev (no external processor)
router.post("/checkout", authenticate, (req: AuthRequest, res: Response) => {
  const { bookingId, amount, label } = req.body
  if (!bookingId) return res.status(400).json({ error: "bookingId is required" })

  const db = getDatabase()
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as any
  if (!booking) return res.status(404).json({ error: "Booking not found" })
  if (booking.guestId !== req.userId && req.userRole !== "admin") {
    return res.status(403).json({ error: "Unauthorized" })
  }

  const amountToCharge = amount || (booking.paymentType === "deposit" ? booking.depositAmount : booking.totalPrice)
  const normalizedAmount = Number(Number(amountToCharge).toFixed(2))
  if (!normalizedAmount || normalizedAmount <= 0) {
    return res.status(400).json({ error: "Invalid amount" })
  }

  const reference = `MOCK-${Date.now()}`
  db.prepare(
    `INSERT INTO payments (bookingId, userId, amount, paymentType, status, reference)
     VALUES (?, ?, ?, ?, 'succeeded', ?)`,
  ).run(bookingId, req.userId, normalizedAmount, booking.paymentType, reference)

  let nextBalance = booking.balanceDue || 0
  let nextPaymentStatus = "paid"

  if (booking.paymentType === "deposit") {
    const payingDeposit = booking.paymentStatus === "requires_payment"
    if (payingDeposit) {
      nextPaymentStatus = nextBalance > 0 ? "deposit_paid" : "paid"
    } else {
      const remaining = Math.max(0, Number((nextBalance - normalizedAmount).toFixed(2)))
      nextBalance = remaining
      nextPaymentStatus = remaining > 0 ? "deposit_paid" : "paid"
    }
  } else {
    nextBalance = 0
    nextPaymentStatus = "paid"
  }

  const confirmBooking = booking.paymentType === "deposit" ? booking.paymentStatus === "requires_payment" || nextBalance === 0 : true

  db.prepare(
    `UPDATE bookings SET paymentStatus = ?, balanceDue = ?, status = CASE WHEN ? = 1 THEN 'confirmed' ELSE status END, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`,
  ).run(nextPaymentStatus, nextBalance, confirmBooking ? 1 : 0, bookingId)

  const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId)

  res.json({
    message: "Mock payment processed",
    booking: updated,
    receipt: {
      reference,
      amount: normalizedAmount,
      currency: "usd",
      label: label || "Swapbnb Mock Checkout",
    },
  })
})

router.post("/refund", authenticate, requireAdmin, (req: AuthRequest, res: Response) => {
  const { bookingId, amount } = req.body
  if (!bookingId || !amount) return res.status(400).json({ error: "bookingId and amount required" })
  const db = getDatabase()
  const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId)
  if (!booking) return res.status(404).json({ error: "Booking not found" })

  const reference = `REFUND-${Date.now()}`
  db.prepare(
    `INSERT INTO payments (bookingId, userId, amount, paymentType, status, reference)
     VALUES (?, NULL, ?, 'refund', 'succeeded', ?)`,
  ).run(bookingId, Number(amount), reference)

  db.prepare(
    `UPDATE bookings SET paymentStatus = 'refunded', status = 'cancelled', updatedAt = CURRENT_TIMESTAMP WHERE id = ?`,
  ).run(bookingId)

  const updated = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId)
  res.json({
    message: "Deposit refunded",
    booking: updated,
    receipt: { reference, amount: Number(amount) },
  })
})

export default router
