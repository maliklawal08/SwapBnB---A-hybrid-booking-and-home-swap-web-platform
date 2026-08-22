import Database from "better-sqlite3"
import path from "path"
import fs from "fs"
import { fileURLToPath } from "url"
import bcrypt from "bcryptjs"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, "../../data/swapbnb.db")

let db: Database.Database

export function getDatabase(): Database.Database {
  if (!db) {
    // Ensure the data directory exists so better-sqlite3 can create/open the DB file
    const dir = path.dirname(dbPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }

    db = new Database(dbPath)
    db.pragma("journal_mode = WAL")
  }
  return db
}

export function initializeDatabase() {
  const database = getDatabase()

  const ensureColumn = (table: string, column: string, definition: string) => {
    const info = database.prepare(`PRAGMA table_info(${table})`).all()
    const exists = info.some((c: any) => c.name === column)
    if (!exists) {
      database.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`)
    }
  }

  // Users table
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      bio TEXT,
      avatar TEXT,
      phone TEXT,
      verified BOOLEAN DEFAULT 0,
      role TEXT DEFAULT 'user',
      status TEXT DEFAULT 'active',
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `)

  ensureColumn("users", "role", "role TEXT DEFAULT 'user'")
  ensureColumn("users", "status", "status TEXT DEFAULT 'active'")

  // Properties table
  database.exec(`
    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      country TEXT NOT NULL,
      state TEXT NOT NULL,
      county TEXT,
      latitude REAL,
      longitude REAL,
      bedrooms INTEGER,
      bathrooms INTEGER,
      maxGuests INTEGER,
      pricePerNight REAL,
      image TEXT,
      images TEXT,
      coverImage INTEGER DEFAULT 0,
      amenities TEXT,
      rules TEXT,
      swapEnabled BOOLEAN DEFAULT 1,
      active BOOLEAN DEFAULT 1,
      featured BOOLEAN DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id)
    )
  `)

  ensureColumn("properties", "featured", "featured BOOLEAN DEFAULT 0")
  ensureColumn("properties", "images", "images TEXT")
  ensureColumn("properties", "coverImage", "coverImage INTEGER DEFAULT 0")
  ensureColumn("properties", "swapOnly", "swapOnly BOOLEAN DEFAULT 0")

  // Bookings table
  database.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      propertyId INTEGER NOT NULL,
      guestId INTEGER NOT NULL,
      hostId INTEGER NOT NULL,
      checkIn TEXT NOT NULL,
      checkOut TEXT NOT NULL,
      guests INTEGER,
      totalPrice REAL,
      status TEXT DEFAULT 'pending',
      paymentId TEXT,
      paymentStatus TEXT DEFAULT 'pending',
      paymentType TEXT DEFAULT 'full',
      depositAmount REAL DEFAULT 0,
      balanceDue REAL DEFAULT 0,
      nights INTEGER DEFAULT 1,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (propertyId) REFERENCES properties(id),
      FOREIGN KEY (guestId) REFERENCES users(id),
      FOREIGN KEY (hostId) REFERENCES users(id)
    )
  `)

  ensureColumn("bookings", "paymentStatus", "paymentStatus TEXT DEFAULT 'pending'")
  ensureColumn("bookings", "paymentType", "paymentType TEXT DEFAULT 'full'")
  ensureColumn("bookings", "depositAmount", "depositAmount REAL DEFAULT 0")
  ensureColumn("bookings", "balanceDue", "balanceDue REAL DEFAULT 0")
  ensureColumn("bookings", "nights", "nights INTEGER DEFAULT 1")

  // Swaps table
  // Create swaps table with proposer/target column naming. If an older schema exists
  // using property1Id/property2Id, perform a migration to the new schema.
  const info = database.prepare("PRAGMA table_info(swaps)").all()
  const hasOldColumns = info && info.some((c: any) => c.name === "property1Id")

  if (hasOldColumns) {
    // perform migration: create new table, copy data, drop old, rename
    database.exec(`
      CREATE TABLE IF NOT EXISTS swaps_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        proposer_property_id INTEGER NOT NULL,
        target_property_id INTEGER NOT NULL,
        proposer_user_id INTEGER NOT NULL,
        target_user_id INTEGER NOT NULL,
        proposer_check_in TEXT NOT NULL,
        proposer_check_out TEXT NOT NULL,
        target_check_in TEXT NOT NULL,
        target_check_out TEXT NOT NULL,
        deposit REAL DEFAULT 0,
        status TEXT DEFAULT 'pending',
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (proposer_property_id) REFERENCES properties(id),
        FOREIGN KEY (target_property_id) REFERENCES properties(id),
        FOREIGN KEY (proposer_user_id) REFERENCES users(id),
        FOREIGN KEY (target_user_id) REFERENCES users(id)
      );
    `)

    // Copy existing data mapping old column names to new ones
    database.exec(`
      INSERT INTO swaps_new (id, proposer_property_id, target_property_id, proposer_user_id, target_user_id, proposer_check_in, proposer_check_out, target_check_in, target_check_out, deposit, status, createdAt, updatedAt)
      SELECT id, property1Id, property2Id, user1Id, user2Id, checkIn1, checkOut1, checkIn2, checkOut2, deposit, status, createdAt, updatedAt FROM swaps;
    `)

    database.exec(`DROP TABLE swaps;`)
    database.exec(`ALTER TABLE swaps_new RENAME TO swaps;`)
  }

  database.exec(`
    CREATE TABLE IF NOT EXISTS swaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      proposer_property_id INTEGER NOT NULL,
      target_property_id INTEGER NOT NULL,
      proposer_user_id INTEGER NOT NULL,
      target_user_id INTEGER NOT NULL,
      proposer_check_in TEXT NOT NULL,
      proposer_check_out TEXT NOT NULL,
      target_check_in TEXT NOT NULL,
      target_check_out TEXT NOT NULL,
      deposit REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      completedAt TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (proposer_property_id) REFERENCES properties(id),
      FOREIGN KEY (target_property_id) REFERENCES properties(id),
      FOREIGN KEY (proposer_user_id) REFERENCES users(id),
      FOREIGN KEY (target_user_id) REFERENCES users(id)
    )
  `)

  ensureColumn("swaps", "completedAt", "completedAt TEXT")

  // Messages table
  database.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      senderId INTEGER NOT NULL,
      receiverId INTEGER NOT NULL,
      content TEXT NOT NULL,
      read BOOLEAN DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (senderId) REFERENCES users(id),
      FOREIGN KEY (receiverId) REFERENCES users(id)
    )
  `)

  // Reviews table
  database.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reviewerId INTEGER NOT NULL,
      revieweeId INTEGER NOT NULL,
      propertyId INTEGER,
      bookingId INTEGER,
      swapId INTEGER,
      rating INTEGER,
      comment TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reviewerId) REFERENCES users(id),
      FOREIGN KEY (revieweeId) REFERENCES users(id),
      FOREIGN KEY (propertyId) REFERENCES properties(id),
      FOREIGN KEY (bookingId) REFERENCES bookings(id),
      FOREIGN KEY (swapId) REFERENCES swaps(id)
    )
  `)

  ensureColumn("reviews", "propertyId", "propertyId INTEGER")
  ensureColumn("reviews", "swapId", "swapId INTEGER")

  database.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bookingId INTEGER,
      swapId INTEGER,
      userId INTEGER,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'usd',
      paymentType TEXT DEFAULT 'full',
      status TEXT DEFAULT 'succeeded',
      reference TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (bookingId) REFERENCES bookings(id),
      FOREIGN KEY (swapId) REFERENCES swaps(id),
      FOREIGN KEY (userId) REFERENCES users(id)
    )
  `)

    // Property unavailability table (manual blocks from owners)
    database.exec(`
      CREATE TABLE IF NOT EXISTS property_unavailability (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        propertyId INTEGER NOT NULL,
        startDate TEXT NOT NULL,
        endDate TEXT NOT NULL,
        status TEXT DEFAULT 'blocked',
        note TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (propertyId) REFERENCES properties(id)
      )
    `)

    const adminExists = database.prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get()
    if (!adminExists) {
      const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || "admin@swapbnb.com"
      const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || "ChangeMe123!"
      const hash = bcrypt.hashSync(adminPassword, 10)
      database
        .prepare(
          `INSERT INTO users (name, email, password, role, status, verified)
           VALUES (?, ?, ?, 'admin', 'active', 1)`
        )
        .run("Swapbnb Admin", adminEmail, hash)
      console.log(`Default admin created (email: ${adminEmail})`)
    }

  console.log("Database initialized successfully")
}
