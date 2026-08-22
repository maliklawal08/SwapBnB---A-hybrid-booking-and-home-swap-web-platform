import { Router, type Response } from "express"
import { getDatabase } from "../db/init.js"
import { authenticate, type AuthRequest } from "../middleware/auth.js"

const router = Router()

// Get conversations
router.get("/", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const conversations = db
      .prepare(`
      SELECT DISTINCT 
        CASE WHEN senderId = ? THEN receiverId ELSE senderId END as userId,
        MAX(createdAt) as lastMessageTime
      FROM messages
      WHERE senderId = ? OR receiverId = ?
      GROUP BY userId
      ORDER BY lastMessageTime DESC
    `)
      .all(req.userId, req.userId, req.userId)

    res.json(conversations)
  } catch (error) {
    res.status(500).json({ error: "Error fetching conversations" })
  }
})

// Get messages with specific user
router.get("/:userId", authenticate, (req: AuthRequest, res: Response) => {
  try {
    const db = getDatabase()
    const messages = db
      .prepare(`
      SELECT * FROM messages
      WHERE (senderId = ? AND receiverId = ?) OR (senderId = ? AND receiverId = ?)
      ORDER BY createdAt ASC
    `)
      .all(req.userId, req.params.userId, req.params.userId, req.userId)

    // Mark as read
    db.prepare("UPDATE messages SET read = 1 WHERE receiverId = ? AND senderId = ?").run(req.userId, req.params.userId)

    res.json(messages)
  } catch (error) {
    res.status(500).json({ error: "Error fetching messages" })
  }
})

// Send message
router.post("/", authenticate, (req: AuthRequest, res: Response) => {
  const { receiverId, content } = req.body

  if (!receiverId || !content) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  try {
    const db = getDatabase()
    const result = db
      .prepare(`
      INSERT INTO messages (senderId, receiverId, content)
      VALUES (?, ?, ?)
    `)
      .run(req.userId, receiverId, content)

    const message = db.prepare("SELECT * FROM messages WHERE id = ?").get(result.lastInsertRowid)
    res.status(201).json(message)
  } catch (error) {
    res.status(500).json({ error: "Error sending message" })
  }
})

export default router
