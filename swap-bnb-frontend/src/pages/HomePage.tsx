import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Globe, Banknote, Shield, Compass } from "lucide-react"
import SearchForm from "../components/SearchForm"
import PropertyCard from "../components/PropertyCard"
import { api } from "../services/api"
import { useAuth } from "../hooks/useAuth"

export default function HomePage() {
  const { user, loading } = useAuth()
  const [featured, setFeatured] = useState<any[]>([])
  const [allProperties, setAllProperties] = useState<any[]>([])

  useEffect(() => {
    const loadProperties = async () => {
      try {
        if (user && user.role !== "admin") {
          // For logged-in users, load all properties (Airbnb-style)
          const response = await api.get("/properties")
          setAllProperties(response.data || [])
        } else {
          // For non-logged-in users, just load featured properties
          const response = await api.get("/properties", { params: { limit: 6 } })
          setFeatured((response.data || []).slice(0, 6))
        }
      } catch (error) {
        console.error("Failed to load properties", error)
      }
    }
    if (!loading) {
      loadProperties()
    }
  }, [user, loading])

  // If loading auth, show a loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  // Logged-in user view (Airbnb-style listings)
  if (user && user.role !== "admin") {
    return (
      <div className="bg-white">
        {/* Search Section */}
        <section className="bg-gradient-to-b from-red-50 to-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SearchForm />
          </div>
        </section>

        {/* All Properties Listing */}
        <section className="py-12 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-bold">Explore all properties</h2>
              <p className="text-gray-600 mt-2">Discover unique homes around the world</p>
            </div>
            {allProperties.length === 0 ? (
              <p className="text-gray-500">No properties available at the moment.</p>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6">
                {allProperties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
                </div>
            )}
          </div>
        </section>
      </div>
    )
  }

  // Non-logged-in user view (Marketing page)
  return (
    <>
      <section className="bg-gradient-to-b from-red-50 to-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Travel the World, <span className="text-[#dc143c]">Stay for Free</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Swap homes with travelers worldwide or book unique properties. Experience authentic travel without
              breaking the bank.
            </p>
          </div>

          <SearchForm />
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-sm uppercase tracking-wide text-[#dc143c]">Featured stays</p>
              <h2 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
                <Compass className="text-[#dc143c]" /> Handpicked for you
              </h2>
            </div>
            <Link to="/search" className="text-[#dc143c] font-semibold">
              Explore all →
            </Link>
          </div>
          {featured.length === 0 ? (
            <p className="text-gray-500">Fresh listings will appear here soon.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 xl:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
              {featured.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">Why Choose Swapbnb?</h2>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow">
              <Globe className="w-12 h-12 text-[#dc143c] mb-4" />
              <h3 className="text-xl font-bold mb-3">Global Community</h3>
              <p className="text-gray-600">
                Connect with travelers from 150+ countries and experience authentic local living.
              </p>
            </div>
            <div className="p-8 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow">
              <Banknote className="w-12 h-12 text-[#dc143c] mb-4" />
              <h3 className="text-xl font-bold mb-3">Affordable Travel</h3>
              <p className="text-gray-600">
                Swap homes for free or book at fair prices. Save up to 60% on accommodation costs.
              </p>
            </div>
            <div className="p-8 rounded-lg border border-gray-200 hover:shadow-lg transition-shadow">
              <Shield className="w-12 h-12 text-[#dc143c] mb-4" />
              <h3 className="text-xl font-bold mb-3">Safe & Secure</h3>
              <p className="text-gray-600">
                Verified hosts, secure payments, and comprehensive insurance protection for every booking.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#dc143c] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Start Your Journey?</h2>
              <p className="text-red-100 mb-6">Join thousands of travelers who've discovered the world affordably.</p>
            </div>
            <Link
              to="/signup"
              className="bg-white text-[#dc143c] px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 whitespace-nowrap"
            >
              Get Started Today
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
