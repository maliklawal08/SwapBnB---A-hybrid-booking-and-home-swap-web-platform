import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import path from "path"
import { fileURLToPath } from "url"
import "express-async-errors"
import { initializeDatabase } from "./db/init.js"
import authRoutes from "./routes/auth.js"
import propertiesRoutes from "./routes/properties.js"
import bookingsRoutes from "./routes/bookings.js"
import swapsRoutes from "./routes/swaps.js"
import messagesRoutes from "./routes/messages.js"
import reviewsRoutes from "./routes/reviews.js"
import paymentsRoutes from "./routes/payments.js"
import adminRoutes from "./routes/admin.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  }),
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// Serve uploaded images statically
app.use("/uploads", express.static(path.join(__dirname, "../uploads")))

// Initialize database
initializeDatabase()

// Routes
app.use("/api/auth", authRoutes)
app.use("/api/properties", propertiesRoutes)
app.use("/api/bookings", bookingsRoutes)
app.use("/api/swaps", swapsRoutes)
app.use("/api/messages", messagesRoutes)
app.use("/api/reviews", reviewsRoutes)
app.use("/api/payments", paymentsRoutes)
app.use("/api/admin", adminRoutes)

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" })
})

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err)
  res.status(err.status || 500).json({
    status: err.status || 500,
    message: err.message || "Internal server error",
  })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
