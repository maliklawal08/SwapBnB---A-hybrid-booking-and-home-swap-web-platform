"use client"

import { useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams, Link } from "react-router-dom"
import { api } from "../services/api"
import { Calendar, Users, CreditCard, Loader2 } from "lucide-react"
import { useAuth } from "../hooks/useAuth"

interface Property {
  id: number
  title: string
  country: string
  state: string
  county?: string
  pricePerNight: number
  image?: string
  maxGuests?: number
}

interface BookingResponse {
  booking: any
  payment: {
    amountDue: number
    totalPrice: number
    serviceFee: number
    nights: number
    paymentType: "full" | "deposit"
  }
}

export default function NewBookingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const propertyId = search.get("property")
  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [paymentState, setPaymentState] = useState<BookingResponse["payment"] | null>(null)
  const [booking, setBooking] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [paymentStep, setPaymentStep] = useState<"idle" | "awaiting" | "paid">("idle")

  const [checkIn, setCheckIn] = useState("")
  const [checkOut, setCheckOut] = useState("")
  const [guests, setGuests] = useState("1")
  const [paymentType, setPaymentType] = useState<"full" | "deposit">("full")
  const [depositRate, setDepositRate] = useState(0.2)

  useEffect(() => {
    if (!propertyId) {
      setError("Missing property reference")
      setLoading(false)
      return
    }
    const loadProperty = async () => {
      try {
        const response = await api.get(`/properties/${propertyId}`)
        setProperty({
          id: response.data.id,
          title: response.data.title,
          country: response.data.country,
          state: response.data.state,
          county: response.data.county,
          pricePerNight: response.data.pricePerNight,
          image: response.data.image,
          maxGuests: response.data.maxGuests,
        })
      } catch (e) {
        setError("Property not found")
      } finally {
        setLoading(false)
      }
    }
    loadProperty()
  }, [propertyId])

  const totalNights = useMemo(() => {
    if (!checkIn || !checkOut) return 0
    const start = new Date(checkIn)
    const end = new Date(checkOut)
    const diff = end.getTime() - start.getTime()
    return diff <= 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24))
  }, [checkIn, checkOut])

  const estimatedTotal = useMemo(() => {
    if (!property || !totalNights) return 0
    const base = totalNights * property.pricePerNight
    return Number((base * 1.1).toFixed(2))
  }, [property, totalNights])

  const depositPreview = useMemo(() => {
    if (paymentType === "full") return estimatedTotal
    return Number((estimatedTotal * depositRate).toFixed(2))
  }, [estimatedTotal, paymentType, depositRate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      navigate("/login")
      return
    }
    if (!propertyId) return
    if (!checkIn || !checkOut) {
      setError("Please select check-in and check-out dates")
      return
    }
    if (checkOut < checkIn) {
      setError("Check-out must be after check-in")
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const response = await api.post<BookingResponse>("/bookings", {
        propertyId: Number(propertyId),
        checkIn,
        checkOut,
        guests: Number(guests),
        paymentType,
        depositRate,
      })
      setBooking(response.data.booking)
      setPaymentState(response.data.payment)
      setPaymentStep("awaiting")
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to create booking")
    } finally {
      setSubmitting(false)
    }
  }

  const handleMockPayment = async () => {
    if (!booking || !paymentState) return
    setSubmitting(true)
    try {
      const payload = {
        bookingId: booking.id,
        amount: paymentState.amountDue,
        label: paymentType === "deposit" ? "Deposit" : "Full Payment",
      }
      const response = await api.post("/payments/checkout", payload)
      setBooking(response.data.booking)
      setPaymentStep("paid")
      setTimeout(() => navigate("/bookings"), 1200)
    } catch (err: any) {
      setError(err?.response?.data?.error || "Payment failed")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#dc143c] animate-spin" />
      </div>
    )
  }

  if (error && !property) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-gray-700">{error}</p>
        <Link to="/search" className="text-[#dc143c] underline">
          Back to search
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h1 className="text-2xl font-bold mb-6">Request to stay at {property?.title}</h1>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-semibold mb-2">Check-in</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#dc143c]"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Check-out</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="date"
                  value={checkOut}
                  min={checkIn || undefined}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#dc143c]"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Guests</label>
              <div className="relative">
                <Users className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#dc143c]"
                >
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={g}>
                      {g} {g === 1 ? "Guest" : "Guests"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-3">Payment preference</label>
              <div className="space-y-3">
                <label className={`flex items-center gap-3 border rounded-xl p-3 cursor-pointer ${paymentType === "full" ? "border-[#dc143c] bg-red-50" : "border-gray-200"}`}>
                  <input
                    type="radio"
                    name="paymentType"
                    value="full"
                    checked={paymentType === "full"}
                    onChange={() => setPaymentType("full")}
                  />
                  <div>
                    <p className="font-semibold">Full payment</p>
                    <p className="text-sm text-gray-500">Pay everything now and relax</p>
                  </div>
                </label>
                <label className={`flex items-center gap-3 border rounded-xl p-3 cursor-pointer ${paymentType === "deposit" ? "border-[#dc143c] bg-red-50" : "border-gray-200"}`}>
                  <input
                    type="radio"
                    name="paymentType"
                    value="deposit"
                    checked={paymentType === "deposit"}
                    onChange={() => setPaymentType("deposit")}
                  />
                  <div className="flex-1">
                    <p className="font-semibold">Deposit only</p>
                    <p className="text-sm text-gray-500">Secure the stay now and pay the rest later</p>
                    <div className={`mt-3 ${paymentType === "deposit" ? "opacity-100" : "opacity-40"}`}>
                      <input
                        type="range"
                        min={0.1}
                        max={0.5}
                        step={0.05}
                        value={depositRate}
                        disabled={paymentType !== "deposit"}
                        onChange={(e) => setDepositRate(Number(e.target.value))}
                        className="w-full"
                      />
                      <p className="text-xs text-gray-500 mt-1">Deposit {Math.round(depositRate * 100)}% today</p>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#dc143c] text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard size={18} />}
              {submitting ? "Processing..." : "Continue to payment"}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-bold mb-4">Stay summary</h2>
          <div className="space-y-4">
            <div className="flex justify-between text-sm text-gray-600">
              <span>{totalNights || 1} night{totalNights === 1 ? "" : "s"} x ${property?.pricePerNight}</span>
              <span>${((property?.pricePerNight || 0) * (totalNights || 1)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Service fee (10%)</span>
              <span>${(estimatedTotal - (property?.pricePerNight || 0) * (totalNights || 1)).toFixed(2)}</span>
            </div>
            <div className="border-t pt-4 flex justify-between text-base font-semibold">
              <span>Total due</span>
              <span>${estimatedTotal.toFixed(2)}</span>
            </div>
            <div className="bg-gray-50 p-4 rounded-xl">
              <p className="text-sm text-gray-500">Due today</p>
              <p className="text-3xl font-bold text-[#dc143c]">${depositPreview.toFixed(2)}</p>
            </div>
          </div>

          {paymentState && (
            <div className="mt-8 border-t pt-6 space-y-3">
              <p className="font-semibold">Mock checkout</p>
              <p className="text-sm text-gray-500">
                This environment does not collect real card details. Click the button below to simulate a {paymentState.paymentType === "deposit" ? "deposit" : "full"} payment.
              </p>
              <button
                type="button"
                onClick={handleMockPayment}
                disabled={submitting || paymentStep === "paid"}
                className="w-full bg-black text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard size={18} />} 
                {paymentStep === "paid" ? "Payment confirmed" : `Pay $${paymentState.amountDue.toFixed(2)}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
