
import { Router, type Response } from "express"
import multer from "multer"
import path from "path"
import { fileURLToPath } from "url"
import fs from "fs"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadDir = path.join(__dirname, "../../uploads")

// Ensure uploads directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
    cb(null, "property-" + uniqueSuffix + path.extname(file.originalname))
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)
    if (mimetype && extname) {
      return cb(null, true)
    }
    cb(new Error("Only image files are allowed (jpeg, jpg, png, gif, webp)"))
  },
})

interface Property {
  id: number;
  userId: number;
  title: string;
  description?: string;
  country: string;
  state: string;
  county?: string;
  bedrooms?: number;
  bathrooms?: number;
  maxGuests?: number;
  pricePerNight: number;
  image?: string;
  images?: string;
  coverImage?: number;
  amenities?: string;
  rules?: string;
  swapEnabled?: boolean;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
import { getDatabase } from "../db/init.js"
import { authenticate, type AuthRequest } from "../middleware/auth.js"

const router = Router()

// ////////////////////////////////////////////////////////////////
//                    Upload property images                    ///
// ////////////////////////////////////////////////////////////////
router.post("/upload-images", authenticate, upload.array("images", 5), (req: AuthRequest, res: Response) => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({ error: "No image files uploaded" })
    }
    // Return array of relative URL paths
    const imageUrls = req.files.map(file => `/uploads/${file.filename}`)
    res.json({ imageUrls })
  } catch (error: any) {
    console.error("Image upload error:", error)
    res.status(500).json({ error: error.message || "Error uploading images" })
  }
})

// ////////////////////////////////////////////////////////////////
//         Get properties belonging to the logged-in user        //
// ////////////////////////////////////////////////////////////////
router.get("/mine", authenticate, (req: AuthRequest, res: Response) => {
  try {
    console.log("[properties] GET /mine handler invoked, userId=", req.userId)
    const db = getDatabase();
    const properties = db.prepare("SELECT * FROM properties WHERE userId = ?").all(req.userId) as Property[];
    res.json(properties || []);
  } catch (error) {
    res.status(500).json({ status: 500, message: "Error fetching user's properties" });
  }
});


// ////////////////////////////////////////////////////////////////
//                Get all properties with filters               ///
// ////////////////////////////////////////////////////////////////
router.get("/", (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
      const { search, country, state, county, maxPrice, checkIn, checkOut, swapOnly, limit } = req.query

    let query = "SELECT * FROM properties WHERE active = 1"
    const params: any[] = []

    // If a generic `search` is provided, run a broad LIKE against several text columns.
    // Fallback to `country` for compatibility.
    const qSearch = Array.isArray(search) ? search[0] : (search as string | undefined)
    const qCountry = Array.isArray(country) ? country[0] : (country as string | undefined)
      const qState = Array.isArray(state) ? state[0] : (state as string | undefined)
      const qCounty = Array.isArray(county) ? county[0] : (county as string | undefined)

      if (qSearch) {
        query += " AND (title LIKE ? OR description LIKE ? OR amenities LIKE ? OR rules LIKE ? )"
        const like = `%${qSearch}%`
        params.push(like, like, like, like)
      }

      // Apply explicit geographic filters when provided
      if (qCountry) {
        query += " AND country LIKE ?"
        params.push(`%${qCountry}%`)
      }
      if (qState) {
        query += " AND state LIKE ?"
        params.push(`%${qState}%`)
      }
      if (qCounty) {
        query += " AND county LIKE ?"
        params.push(`%${qCounty}%`)
    }

    if (maxPrice) {
      query += " AND pricePerNight <= ?"
      params.push(maxPrice)
    }

    if (swapOnly && (swapOnly === "1" || swapOnly === "true")) {
      query += " AND swapEnabled = 1"
    }

    // If check-in and check-out are provided, exclude properties that have a conflicting booking
    if (checkIn && checkOut) {
      query += ` AND NOT EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.propertyId = properties.id
          AND b.status != 'cancelled'
          AND (b.checkIn < ? AND b.checkOut > ?)
      )`
      params.push(checkOut, checkIn)
    }

    if (limit) {
      query += " LIMIT ?"
      params.push(Number(limit))
    }

    const properties = db.prepare(query).all(...params)
    res.json(properties)
  } catch (error) {
    res.status(500).json({ error: "Error fetching properties" })
  }
})

// ////////////////////////////////////////////////////////////////
//                Get property by ID                            ///
// ////////////////////////////////////////////////////////////////
router.get("/:id", (req: AuthRequest, res: Response) => {
  try {
    console.log("[properties] GET /:id handler invoked, id=", req.params.id)
    const db = getDatabase()
    const property = db.prepare("SELECT * FROM properties WHERE id = ?").get(req.params.id) as Property;

    if (!property) {
      return res.status(404).json({ error: "Property not found" })
    }

    res.json(property)
  } catch (error) {
    res.status(500).json({ error: "Error fetching property" })
  }
})


// Get availability ranges for a property (bookings, swaps, manual blocks)
router.get("/:id/availability", (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const propertyId = Number(req.params.id)

    // bookings (status != cancelled)
    const bookings = db
      .prepare("SELECT id, checkIn, checkOut, status FROM bookings WHERE propertyId = ? AND status != 'cancelled'")
      .all(propertyId)

    const bookingRanges = bookings.map((b: any) => ({
      start: b.checkIn,
      end: b.checkOut,
      type: "booking",
      sourceId: b.id,
      status: b.status,
    }))

    // swaps (any swap that refers to this property and is not cancelled)
    const swaps = db
      .prepare("SELECT * FROM swaps WHERE (proposer_property_id = ? OR target_property_id = ?) AND status != 'cancelled'")
      .all(propertyId, propertyId)

    const swapRanges: any[] = []
    swaps.forEach((s: any) => {
      if (s.proposer_property_id === propertyId) {
        swapRanges.push({ start: s.proposer_check_in, end: s.proposer_check_out, type: "swap", sourceId: s.id, status: s.status })
      }
      if (s.target_property_id === propertyId) {
        swapRanges.push({ start: s.target_check_in, end: s.target_check_out, type: "swap", sourceId: s.id, status: s.status })
      }
    })

    // manual blocks
    const blocks = db.prepare("SELECT id, startDate, endDate, status, note FROM property_unavailability WHERE propertyId = ?").all(propertyId)
    const blockRanges = blocks.map((b: any) => ({ start: b.startDate, end: b.endDate, type: "blocked", sourceId: b.id, status: b.status, note: b.note }))

    const all = [...bookingRanges, ...swapRanges, ...blockRanges]
    // sort by start date
    all.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))

    res.json(all)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Error fetching availability" })
  }
})


// ////////////////////////////////////////////////////////////////
//                      Create property                         ///   
// ////////////////////////////////////////////////////////////////
router.post("/", authenticate, (req: AuthRequest, res: Response) => {
  const { title, description, country, state, county, bedrooms, bathrooms, maxGuests, pricePerNight, amenities, rules, images, coverImage } = req.body

  if (!title || !country || !state || !pricePerNight) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  try {
    const db = getDatabase()
    // For backward compatibility, set image to first image or cover image
    const imageArray = images || []
    const coverIdx = coverImage || 0
    const primaryImage = imageArray[coverIdx] || imageArray[0] || null
    
    const result = db
      .prepare(`
      INSERT INTO properties (userId, title, description, country, state, county, bedrooms, bathrooms, maxGuests, pricePerNight, image, images, coverImage, amenities, rules)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
      .run(
        req.userId,
        title,
        description,
        country,
        state,
        county || null,
        bedrooms,
        bathrooms,
        maxGuests,
        pricePerNight,
        primaryImage,
        JSON.stringify(imageArray),
        coverIdx,
        JSON.stringify(amenities),
        rules,
      )

    const property = db.prepare("SELECT * FROM properties WHERE id = ?").get(result.lastInsertRowid)
    res.status(201).json(property)
  } catch (error) {
    res.status(500).json({ error: "Error creating property" })
  }
})


// ////////////////////////////////////////////////////////////////
//                      Update property                         ///   
// ////////////////////////////////////////////////////////////////
router.put("/:id", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const property = db.prepare("SELECT * FROM properties WHERE id = ? AND userId = ?").get(req.params.id, req.userId) as Property;

    if (!property) {
      return res.status(404).json({ error: "Property not found or unauthorized" })
    }

    const { title, description, country, state, county, bedrooms, bathrooms, maxGuests, pricePerNight, amenities, rules, active, images, coverImage } =
      req.body

    // Update primary image based on cover selection
    let primaryImage = property.image
    if (images !== undefined) {
      const imageArray = images || []
      const coverIdx = coverImage !== undefined ? coverImage : (property.coverImage || 0)
      primaryImage = imageArray[coverIdx] || imageArray[0] || null
    }

    db.prepare(`
      UPDATE properties
      SET title = ?, description = ?, country = ?, state = ?, county = ?, bedrooms = ?, bathrooms = ?, maxGuests = ?, pricePerNight = ?, image = ?, images = ?, coverImage = ?, amenities = ?, rules = ?, active = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title || property.title,
      description || property.description,
      country || (property as any).country,
      state || (property as any).state,
      county || (property as any).county,
      bedrooms || property.bedrooms,
      bathrooms || property.bathrooms,
      maxGuests || property.maxGuests,
      pricePerNight || property.pricePerNight,
      primaryImage,
      images !== undefined ? JSON.stringify(images) : property.images,
      coverImage !== undefined ? coverImage : property.coverImage,
      amenities ? JSON.stringify(amenities) : property.amenities,
      rules || property.rules,
      active !== undefined ? active : property.active,
      req.params.id,
    )

    const updated = db.prepare("SELECT * FROM properties WHERE id = ?").get(req.params.id)
    res.json(updated)
  } catch (error) {
    res.status(500).json({ error: "Error updating property" })
  }
})

// Delete property
router.delete("/:id", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const property = db.prepare("SELECT * FROM properties WHERE id = ? AND userId = ?").get(req.params.id, req.userId)

    if (!property) {
      return res.status(404).json({ error: "Property not found or unauthorized" })
    }

    db.prepare("DELETE FROM properties WHERE id = ?").run(req.params.id)
    res.json({ message: "Property deleted" })
  } catch (error) {
    res.status(500).json({ error: "Error deleting property" })
  }
})

export default router
