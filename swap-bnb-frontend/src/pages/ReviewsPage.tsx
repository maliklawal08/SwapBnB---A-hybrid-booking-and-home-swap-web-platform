"use client"

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import { Star } from "lucide-react"

interface Review {
  id: number
  reviewer_id: number
  rating: number
  title: string
  comment: string
  created_at: string
  reviewer_name: string
}

export default function ReviewsPage() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const [reviews, setReviews] = useState<Review[]>([])
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [averageRating, setAverageRating] = useState(0)

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login")
    }
  }, [user, loading, navigate])

  useEffect(() => {
    if (user) {
      loadReviews()
    }
  }, [user])

  const loadReviews = async () => {
    setLoadingReviews(true)
    try {
      const response = await fetch(`http://localhost:5000/api/users/${user?.id}/reviews`, {
        credentials: "include",
      })
      if (!response.ok) throw new Error("Failed to load reviews")
      const data = await response.json()
      setReviews(data.reviews || [])

      const avg =
        data.reviews.length > 0
          ? (data.reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / data.reviews.length).toFixed(2)
          : 0
      setAverageRating(Number(avg))
    } catch (error) {
      console.error("Failed to load reviews:", error)
    } finally {
      setLoadingReviews(false)
    }
  }

  if (loading || !user) {
    return null
  }

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">Your Reviews</h1>

        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 mb-2">Overall Rating</p>
              <div className="flex items-center gap-3">
                <div className="text-5xl font-bold text-red-600">{averageRating}</div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      size={24}
                      className={i <= Math.round(averageRating) ? "fill-yellow-400 text-yellow-400" : "text-gray-400"}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold">{reviews.length}</p>
              <p className="text-gray-600">Total Reviews</p>
            </div>
          </div>
        </div>

        {loadingReviews ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading reviews...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Star size={48} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-2xl font-bold mb-4">No reviews yet</h2>
            <p className="text-gray-600">Complete a booking to receive reviews from guests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{review.title}</h3>
                    <p className="text-sm text-gray-600">{review.reviewer_name}</p>
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        size={18}
                        className={i <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-400"}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-gray-800 mb-2">{review.comment}</p>
                <p className="text-xs text-gray-600">{new Date(review.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
