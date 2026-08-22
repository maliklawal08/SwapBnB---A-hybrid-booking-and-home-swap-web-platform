import { Router, type Response } from "express"

interface User {
  id: number;
  name: string;
  email: string;
  password?: string;
  bio?: string;
  avatar?: string;
  phone?: string;
  verified?: boolean;
  role?: string;
  status?: string;
}
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { getDatabase } from "../db/init.js"
import { authenticate, type AuthRequest } from "../middleware/auth.js"

const router = Router()
const JWT_SECRET = process.env.JWT_SECRET || "secret"

// Sign up
router.post("/signup", (req: AuthRequest, res: Response) => {
  const { name, email, password, adminInviteCode } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ status: 400, message: "Missing required fields" })
  }

  try {
    const db = getDatabase()
    const hashedPassword = bcrypt.hashSync(password, 10)
    const inviteCode = process.env.ADMIN_INVITE_CODE || "swapbnb-admin"
    const role = adminInviteCode && adminInviteCode === inviteCode ? "admin" : "user"

    const result = db
      .prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, ?)
    `)
      .run(name, email, hashedPassword, role)

    const user = db
      .prepare("SELECT id, name, email, role, status FROM users WHERE id = ?")
      .get(result.lastInsertRowid) as User;

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" })
    res.cookie("token", token, { httpOnly: true, secure: false, sameSite: "lax" })

    res.status(201).json(user)
  } catch (error: any) {
    if (error.message.includes("UNIQUE constraint failed")) {
      return res.status(400).json({ status: 400, message: "Email already exists" })
    }
    res.status(500).json({ status: 500, message: "Error creating account" })
  }
})

// Login
router.post("/login", (req: AuthRequest, res: Response) => {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ status: 400, message: "Missing required fields" })
  }

  try {
    const db = getDatabase()
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as User;

    if (!user || !user.password || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ status: 401, message: "Invalid credentials" })
    }

    if (user.status === "blocked") {
      return res.status(403).json({ status: 403, message: "Account blocked. Contact support." })
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" })
    res.cookie("token", token, { httpOnly: true, secure: false, sameSite: "lax" })

    const { password: _, ...userWithoutPassword } = user
    res.json(userWithoutPassword)
  } catch (error) {
    res.status(500).json({ status: 500, message: "Error logging in" })
  }
})

// Get current user
router.get("/me", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const user = db
      .prepare("SELECT id, name, email, bio, avatar, phone, verified, role, status FROM users WHERE id = ?")
      .get(req.userId)
    res.json(user)
  } catch (error) {
    res.status(500).json({ status: 500, message: "Error fetching user" })
  }
})

// Update current user's profile (name, email)
router.put("/me", authenticate, (req: AuthRequest, res: Response) => {
  const { name, email } = req.body
  if (!name && !email) return res.status(400).json({ status: 400, message: "No fields to update" })
  try {
    const db = getDatabase()
    const stmt = db.prepare(`UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email) WHERE id = ?`)
    stmt.run(name || null, email || null, req.userId)
    const user = db
      .prepare("SELECT id, name, email, bio, avatar, phone, verified, role, status FROM users WHERE id = ?")
      .get(req.userId)
    res.json(user)
  } catch (error: any) {
    if (error.message && error.message.includes("UNIQUE constraint failed")) {
      return res.status(400).json({ status: 400, message: "Email already in use" })
    }
    res.status(500).json({ status: 500, message: "Error updating profile" })
  }
})

// Change password
router.post("/change-password", authenticate, (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body
  if (!oldPassword || !newPassword) return res.status(400).json({ status: 400, message: "Missing required fields" })

  try {
    const db = getDatabase()
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.userId) as User
    if (!user || !user.password || !bcrypt.compareSync(oldPassword, user.password)) {
      return res.status(401).json({ status: 401, message: "Old password is incorrect" })
    }

    const hashed = bcrypt.hashSync(newPassword, 10)
    db.prepare("UPDATE users SET password = ? WHERE id = ?").run(hashed, req.userId)
    res.json({ status: 200, message: "Password updated" })
  } catch (error) {
    res.status(500).json({ status: 500, message: "Error changing password" })
  }
})

// Logout
router.post("/logout", (req: AuthRequest, res: Response) => {
  res.clearCookie("token")
  res.json({ status: 200, message: "Logged out successfully" })
})

export default router
