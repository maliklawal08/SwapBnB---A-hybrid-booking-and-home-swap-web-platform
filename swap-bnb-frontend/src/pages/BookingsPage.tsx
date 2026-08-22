"use client"

import { useEffect, useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { Calendar, MapPin, Clock, CreditCard } from "lucide-react"
import { useAuth } from "../hooks/useAuth"
import { api } from "../services/api"

interface Booking {
  id: number
  title: string
  country: string
  state: string
  county?: string
  checkIn: string
  checkOut: string
  totalPrice: number
  status: string
  paymentStatus: string
  balanceDue: number
}

export default function BookingsPage() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loadingBookings, setLoadingBookings] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login")
    }
  }, [user, loading, navigate])

  useEffect(() => {
    if (user) {
      loadBookings()
    }
  }, [user])

  const loadBookings = async () => {
    setLoadingBookings(true)
    try {
      const response = await api.get("/bookings")
      setBookings(response.data.bookings || [])
    } catch (error) {
      console.error("Failed to load bookings:", error)
    } finally {
      setLoadingBookings(false)
    }
  }

  const payBalance = async (bookingId: number, amount: number) => {
    try {
      await api.post("/payments/checkout", { bookingId, amount })
      await loadBookings()
    } catch (error) {
      console.error("Failed to pay balance", error)
      alert("Payment failed. Please try again.")
    }
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      confirmed: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800",
      pending_payment: "bg-yellow-100 text-yellow-800",
      completed: "bg-blue-100 text-blue-800",
      cancelled: "bg-red-100 text-red-800",
    }
    return styles[status] || "bg-gray-100 text-gray-800"
  }

  if (loading || !user) {
    return null
  }

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">My Bookings</h1>

        {loadingBookings ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading bookings...</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <h2 className="text-2xl font-bold mb-4">No bookings yet</h2>
            <p className="text-gray-600 mb-8">Start exploring and make your first booking</p>
            <Link to="/search" className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700">
              Browse Properties
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                <div className="grid md:grid-cols-4 gap-6 items-start">
                  <div className="md:col-span-2">
                    <h3 className="text-xl font-bold mb-2">{booking.title}</h3>
                    <div className="flex items-center gap-2 text-gray-600 mb-4">
                      <MapPin size={16} />
                      {[booking.county, booking.state, booking.country].filter(Boolean).join(", ")}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar size={16} className="text-gray-600" />
                      <span>
                        {booking.checkIn} to {booking.checkOut}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-gray-600" />
                      <span className={`px-2 py-1 rounded font-medium text-xs ${getStatusBadge(booking.status)}`}>
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                      {booking.paymentStatus !== "paid" && (
                        <span className="flex items-center gap-1 text-xs text-amber-600">
                          <CreditCard size={14} /> {booking.paymentStatus}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end">
                    <div className="text-2xl font-bold text-red-600">£{booking.totalPrice?.toFixed(2)}</div>
                    {booking.paymentStatus !== "paid" && booking.balanceDue > 0 && (
                      <button
                        onClick={() => payBalance(booking.id, booking.balanceDue)}
                        className="mt-2 text-sm text-red-600 underline flex items-center gap-1"
                      >
                        <CreditCard size={14} /> Pay balance
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
