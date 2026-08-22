import { Router, type Response } from "express"

interface Property {
  id: number;
  userId: number;
}


import { getDatabase } from "../db/init.js"
import { authenticate, type AuthRequest } from "../middleware/auth.js"

const router = Router()

// Get user's swaps
router.get("/", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()

    // Return enriched swap proposal objects with clearer proposer/target naming
    const rows = db
      .prepare(`
      SELECT s.*, 
        p1.title as proposer_property_title, p1.country as proposer_property_country, p1.state as proposer_property_state, p1.county as proposer_property_county,
        p2.title as target_property_title, p2.country as target_property_country, p2.state as target_property_state, p2.county as target_property_county,
        u1.name as proposer_name, u2.name as target_name
      FROM swaps s
      LEFT JOIN properties p1 ON s.proposer_property_id = p1.id
      LEFT JOIN properties p2 ON s.target_property_id = p2.id
      LEFT JOIN users u1 ON s.proposer_user_id = u1.id
      LEFT JOIN users u2 ON s.target_user_id = u2.id
      WHERE s.proposer_user_id = ? OR s.target_user_id = ?
      ORDER BY s.createdAt DESC
    `)
      .all(req.userId, req.userId)

    // Return rows directly — shape is now stored in DB with proposer/target column names
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: "Error fetching swaps" })
  }
})

// Propose swap
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  // Accept either descriptive names or legacy names for compatibility
  const {
    proposerPropertyId,
    targetPropertyId,
    proposerCheckIn,
    proposerCheckOut,
    targetCheckIn,
    targetCheckOut,
  } = req.body



  if (!proposerPropertyId || !targetPropertyId || !proposerCheckIn || !proposerCheckOut || !targetCheckIn || !targetCheckOut) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  try {
    const db = getDatabase()
    const propProposer = db.prepare("SELECT * FROM properties WHERE id = ?").get(proposerPropertyId) as Property
    const propTarget = db.prepare("SELECT * FROM properties WHERE id = ?").get(targetPropertyId) as Property

    if (!propProposer || !propTarget) {
      return res.status(404).json({ status: 404, message: "Properties not found" })
    }

    // proposer must own the proposerPropertyId
    if (propProposer.userId !== req.userId) {
      return res.status(403).json({ status: 403, message: "You must propose from a property you own" })
    }

    if (propTarget.userId === req.userId) {
      return res.status(400).json({ status: 400, message: "Cannot swap with your own property" })
    }

    // Server-side availability checks
    const conflictFor = (propertyId: number, desiredCheckIn: string, desiredCheckOut: string) => {
      return db
        .prepare(`SELECT 1 FROM bookings WHERE propertyId = ? AND status != 'cancelled' AND (checkIn < ? AND checkOut > ?) LIMIT 1`)
        .get(propertyId, desiredCheckOut, desiredCheckIn)
    }

    if (conflictFor(proposerPropertyId, proposerCheckIn, proposerCheckOut)) {
      return res.status(400).json({ status: 400, message: "Your property is not available for the requested dates" })
    }

    if (conflictFor(targetPropertyId, targetCheckIn, targetCheckOut)) {
      return res.status(400).json({ status: 400, message: "Target property not available for requested dates" })
    }

    const result = db
      .prepare(
        `
      INSERT INTO swaps (proposer_property_id, target_property_id, proposer_user_id, target_user_id, proposer_check_in, proposer_check_out, target_check_in, target_check_out, deposit, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      )
      // store proposer and target in descriptive columns
      .run(proposerPropertyId, targetPropertyId, req.userId, propTarget.userId, proposerCheckIn, proposerCheckOut, targetCheckIn, targetCheckOut, 0, "pending")

    const swap = db.prepare("SELECT * FROM swaps WHERE id = ?").get(result.lastInsertRowid) as any

    res.status(201).json({ swap })
  } catch (error: any) {
    console.error(error)
    res.status(500).json({ status: 500, message: "Error proposing swap" })
  }
})

// Update swap status
router.put("/:id", authenticate, (req: AuthRequest, res: Response) => {
  const { status } = req.body

  try {
    const db = getDatabase()
    const swap = db
      .prepare("SELECT * FROM swaps WHERE id = ? AND (proposer_user_id = ? OR target_user_id = ?)")
      .get(req.params.id, req.userId, req.userId)

    if (!swap) {
      return res.status(404).json({ error: "Swap not found or unauthorized" })
    }

    db.prepare("UPDATE swaps SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(status, req.params.id)

    const updated = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (error) {
    res.status(500).json({ error: "Error updating swap" })
  }
})

// Get a single swap by id (only for participants)
router.get("/:id", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const s = db
      .prepare(
        `
      SELECT s.*, 
        p1.title as proposer_property_title, p1.country as proposer_property_country, p1.state as proposer_property_state, p1.county as proposer_property_county, p1.bedrooms as proposer_bedrooms, p1.bathrooms as proposer_bathrooms, p1.maxGuests as proposer_max_guests, p1.pricePerNight as proposer_price_per_night, p1.description as proposer_description, p1.image as proposer_image,
        p2.title as target_property_title, p2.country as target_property_country, p2.state as target_property_state, p2.county as target_property_county, p2.bedrooms as target_bedrooms, p2.bathrooms as target_bathrooms, p2.maxGuests as target_max_guests, p2.pricePerNight as target_price_per_night, p2.description as target_description, p2.image as target_image,
        u1.name as proposer_name, u2.name as target_name
      FROM swaps s
      LEFT JOIN properties p1 ON s.proposer_property_id = p1.id
      LEFT JOIN properties p2 ON s.target_property_id = p2.id
      LEFT JOIN users u1 ON s.proposer_user_id = u1.id
      LEFT JOIN users u2 ON s.target_user_id = u2.id
      WHERE s.id = ? AND (s.proposer_user_id = ? OR s.target_user_id = ?)
    `,
      )
      .get(req.params.id, req.userId, req.userId) as any

    if (!s) return res.status(404).json({ error: "Swap not found or unauthorized" })

    res.json(s)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Error fetching swap" })
  }
})

// Cancel a swap (only proposer can cancel)
router.post("/:id/cancel", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const swap = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id) as any
    if (!swap) return res.status(404).json({ error: "Swap not found" })
    if (swap.proposer_user_id !== req.userId) return res.status(403).json({ error: "Only proposer can cancel" })
    if (swap.status !== "pending") return res.status(400).json({ error: "Only pending swaps can be cancelled" })

    db.prepare("UPDATE swaps SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run("cancelled", req.params.id)
    const updated = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Error cancelling swap" })
  }
})

// Accept a swap (only target can accept) — creates bookings for both sides
router.post("/:id/accept", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const swap = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id) as any
    if (!swap) return res.status(404).json({ error: "Swap not found" })
    if (swap.target_user_id !== req.userId) return res.status(403).json({ error: "Only target can accept" })
    if (swap.status !== "pending") return res.status(400).json({ error: "Only pending swaps can be accepted" })

    const tx = db.transaction(() => {
      // create booking: proposer stays at target property
      db.prepare(
        `INSERT INTO bookings (propertyId, guestId, hostId, checkIn, checkOut, guests, totalPrice, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(swap.target_property_id, swap.proposer_user_id, swap.target_user_id, swap.target_check_in, swap.target_check_out, 1, 0, "confirmed")

      // create booking: target stays at proposer property
      db.prepare(
        `INSERT INTO bookings (propertyId, guestId, hostId, checkIn, checkOut, guests, totalPrice, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(swap.proposer_property_id, swap.target_user_id, swap.proposer_user_id, swap.proposer_check_in, swap.proposer_check_out, 1, 0, "confirmed")

      db.prepare("UPDATE swaps SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run("accepted", req.params.id)
    })

    tx()

    const updated = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Error accepting swap" })
  }
})

// Decline a swap (only target can decline)
router.post("/:id/decline", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const swap = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id) as any
    if (!swap) return res.status(404).json({ error: "Swap not found" })
    if (swap.target_user_id !== req.userId) return res.status(403).json({ error: "Only target can decline" })
    if (swap.status !== "pending") return res.status(400).json({ error: "Only pending swaps can be declined" })

    db.prepare("UPDATE swaps SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run("rejected", req.params.id)
    const updated = db.prepare("SELECT * FROM swaps WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Error declining swap" })
  }
})

export default router

