"use client"

import { useEffect, useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import { Edit2, Trash2, Plus } from "lucide-react"

export interface Property {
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
  amenities?: string;
  rules?: string;
  swapEnabled?: boolean;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export default function MyPropertiesPage() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const [properties, setProperties] = useState<Property[]>([])
  const [loadingProperties, setLoadingProperties] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (loading) return
    if (!user) {
      navigate("/login")
    } else if (user.role === "admin") {
      navigate("/admin")
    }
  }, [user, loading, navigate])

  useEffect(() => {
    if (user && user.role !== "admin") {
      loadProperties()
    }
  }, [user])

  const loadProperties = async () => {
    setLoadingProperties(true)
    try {
      const response = await fetch(`http://localhost:5000/api/properties/mine`, {
        credentials: "include",
      })
      if (!response.ok) throw new Error("Failed to load properties")
      const data = await response.json()
      setProperties(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoadingProperties(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this property?")) return

    try {
      const response = await fetch(`http://localhost:5000/api/properties/${id}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (!response.ok) throw new Error("Failed to delete property")
      setProperties((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete property")
    }
  }

  if (loading || !user) {
    return null
  }

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl md:text-4xl font-bold">My Properties</h1>
          <Link
            to="/properties/new"
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 flex items-center gap-2"
          >
            <Plus size={20} />
            New Listing
          </Link>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">{error}</div>}

        {loadingProperties ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading properties...</p>
          </div>
        ) : properties.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <h2 className="text-2xl font-bold mb-4">No properties yet</h2>
            <p className="text-gray-600 mb-8">Start by creating your first property listing</p>
            <Link
              to="/properties/new"
              className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
            >
              Create First Listing
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((property) => (
              <div
                key={property.id}
                className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
              >
                <div className="h-48 bg-gray-200 flex items-center justify-center">
                  <div className="text-4xl">🏠</div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold mb-2">{property.title}</h3>
                  <p className="text-gray-600 mb-4">
                    {property.state}, {property.country}
                  </p>
                  <div className="text-2xl font-bold text-red-600 mb-6">
                    ${property.pricePerNight}
                    <span className="text-sm text-gray-600">/night</span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/properties/${property.id}/edit`}
                      className="flex-1 flex items-center justify-center gap-2 bg-gray-200 text-gray-800 hover:bg-gray-300 px-4 py-2 rounded-lg font-medium"
                    >
                      <Edit2 size={18} />
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(property.id)}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-50 text-red-700 hover:bg-red-100 px-4 py-2 rounded-lg font-medium"
                    >
                      <Trash2 size={18} />
                      Delete
                    </button>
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
