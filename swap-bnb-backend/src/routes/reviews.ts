import { Router, type Response } from "express"
import { getDatabase } from "../db/init.js"
import { authenticate, type AuthRequest } from "../middleware/auth.js"

const router = Router()

// Get reviews received by current user
router.get("/", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const reviews = db
      .prepare(
        `
        SELECT r.*, u.name as reviewerName, p.title as propertyTitle
        FROM reviews r
        JOIN users u ON r.reviewerId = u.id
        LEFT JOIN properties p ON p.id = r.propertyId
        WHERE r.revieweeId = ?
        ORDER BY r.createdAt DESC
      `,
      )
      .all(req.userId)

    const avgRatingResult = db
      .prepare(`SELECT AVG(rating) as avgRating FROM reviews WHERE revieweeId = ?`)
      .get(req.userId) as { avgRating?: number } | undefined

    res.json({ reviews, avgRating: avgRatingResult?.avgRating || 0 })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error fetching reviews" })
  }
})

// Reviews for a specific property (public)
router.get("/property/:propertyId", (req, res) => {
  try {
    const db = getDatabase()
    const propertyId = Number(req.params.propertyId)
    const reviews = db
      .prepare(
        `
        SELECT r.*, u.name as reviewerName
        FROM reviews r
        JOIN users u ON r.reviewerId = u.id
        WHERE r.propertyId = ?
        ORDER BY r.createdAt DESC
      `,
      )
      .all(propertyId)

    const stats = db
      .prepare(`SELECT AVG(rating) as avgRating, COUNT(*) as total FROM reviews WHERE propertyId = ?`)
      .get(propertyId) as { avgRating?: number; total?: number }

    res.json({ reviews, avgRating: stats?.avgRating || 0, total: stats?.total || 0 })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error fetching property reviews" })
  }
})

function hasExistingReview(
  db: ReturnType<typeof getDatabase>,
  reviewerId: number,
  propertyId: number,
  bookingId?: number | null,
  swapId?: number | null,
) {
  return db
    .prepare(
      `SELECT 1 FROM reviews WHERE reviewerId = ? AND propertyId = ? AND COALESCE(bookingId, 0) = COALESCE(?, 0) AND COALESCE(swapId, 0) = COALESCE(?, 0)`,
    )
    .get(reviewerId, propertyId, bookingId || null, swapId || null)
}

router.post("/property", authenticate, (req: AuthRequest, res: Response) => {
  const { bookingId, swapId, rating, comment } = req.body
  if (!rating || (!bookingId && !swapId)) {
    return res.status(400).json({ error: "Rating and source (booking or swap) required" })
  }

  try {
    const db = getDatabase()
    let propertyId: number | null = null
    let revieweeId: number | null = null

    if (bookingId) {
      const booking = db
        .prepare("SELECT * FROM bookings WHERE id = ?")
        .get(bookingId) as { propertyId: number; guestId: number; hostId: number; status: string; checkOut: string } | undefined

      if (!booking) return res.status(404).json({ error: "Booking not found" })
      if (booking.guestId !== req.userId) return res.status(403).json({ error: "Only guests can review this booking" })
      const completed = booking.status === "completed" || new Date(booking.checkOut) <= new Date()
      if (!completed) {
        return res.status(400).json({ error: "You can review after the stay completes" })
      }
      propertyId = booking.propertyId
      revieweeId = booking.hostId

      if (hasExistingReview(db, req.userId!, propertyId, bookingId, null)) {
        return res.status(400).json({ error: "You already reviewed this stay" })
      }
    }

    if (swapId && !propertyId) {
      const swap = db
        .prepare("SELECT * FROM swaps WHERE id = ?")
        .get(swapId) as
        | {
            proposer_user_id: number
            target_user_id: number
            proposer_property_id: number
            target_property_id: number
            status: string
          }
        | undefined

      if (!swap) return res.status(404).json({ error: "Swap not found" })
      if (swap.status !== "accepted" && swap.status !== "completed") {
        return res.status(400).json({ error: "Only completed swaps can be reviewed" })
      }

      if (swap.proposer_user_id === req.userId) {
        propertyId = swap.target_property_id
        revieweeId = swap.target_user_id
      } else if (swap.target_user_id === req.userId) {
        propertyId = swap.proposer_property_id
        revieweeId = swap.proposer_user_id
      } else {
        return res.status(403).json({ error: "Unauthorized" })
      }

      if (hasExistingReview(db, req.userId!, propertyId!, undefined, swapId)) {
        return res.status(400).json({ error: "You already reviewed this swap" })
      }
    }

    if (!propertyId || !revieweeId) {
      return res.status(400).json({ error: "Unable to determine property to review" })
    }

    const result = db
      .prepare(
        `
        INSERT INTO reviews (reviewerId, revieweeId, propertyId, bookingId, swapId, rating, comment)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      )
      .run(req.userId, revieweeId, propertyId, bookingId || null, swapId || null, rating, comment)

    const review = db.prepare("SELECT * FROM reviews WHERE id = ?").get(result.lastInsertRowid)
    res.status(201).json(review)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Error creating review" })
  }
})

export default router
