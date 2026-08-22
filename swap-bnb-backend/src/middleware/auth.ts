import type { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import { getDatabase } from "../db/init.js"

export interface AuthRequest extends Request {
  userId?: number
  userRole?: string
  user?: {
    id: number
    role: string
    status: string
    name?: string
    email?: string
  }
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies.token

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret") as { userId: number }
    const db = getDatabase()
    const user = db.prepare("SELECT id, role, status, name, email FROM users WHERE id = ?").get(decoded.userId) as
      | { id: number; role: string; status: string; name?: string; email?: string }
      | undefined

    if (!user) {
      return res.status(401).json({ error: "Unauthorized" })
    }

    if (user.status === "blocked") {
      return res.status(403).json({ error: "Account blocked" })
    }

    req.userId = user.id
    req.userRole = user.role
    req.user = user
    next()
  } catch (error) {
    res.status(401).json({ error: "Invalid token" })
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== "admin") {
    return res.status(403).json({ error: "Admin access required" })
  }
  next()
}
