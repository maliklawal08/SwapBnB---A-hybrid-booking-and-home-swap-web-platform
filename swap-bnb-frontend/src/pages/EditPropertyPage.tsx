"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { propertySchema, PropertyFormValues } from "../schema"
import { Country, State, City } from "country-state-city"
import { useNavigate, useParams } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import ImageDropzone from "../components/ImageDropzone"
import { AMENITIES_LIST } from "../config/amenities"

export default function EditPropertyPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { user, loading } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [images, setImages] = useState<string[]>([])
  const [coverImage, setCoverImage] = useState<number>(0)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertySchema),
  })

  const [countries, setCountries] = useState<any[]>([])
  const [states, setStates] = useState<any[]>([])
  const [counties, setCounties] = useState<any[]>([])

  useEffect(() => {
    if (!loading) {
      if (!user) {
        navigate("/login")
      } else if (user.role === "admin") {
        navigate("/admin")
      }
    }
  }, [loading, user, navigate])

  useEffect(() => {
    setCountries(Country.getAllCountries())
  }, [])

  useEffect(() => {
    const countryVal = watch("country")
    if (!countryVal) return setStates([])
    const country = countries.find((c) => c.name === countryVal || c.isoCode === countryVal)
    if (!country) return setStates([])
    setStates(State.getStatesOfCountry(country.isoCode))
  }, [watch("country"), countries])

  useEffect(() => {
    const countryVal = watch("country")
    const stateVal = watch("state")
    if (!countryVal || !stateVal) return setCounties([])
    const country = countries.find((c) => c.name === countryVal || c.isoCode === countryVal)
    const state = states.find((s) => s.name === stateVal || s.isoCode === stateVal)
    if (!country || !state) return setCounties([])
    setCounties(City.getCitiesOfState(country.isoCode, state.isoCode))
  }, [watch("state"), countries, states])

  useEffect(() => {
    if (!id) return
    const load = async () => {
      try {
        const resp = await fetch(`http://localhost:5000/api/properties/${id}`)
        if (!resp.ok) throw new Error("Failed to load property")
        const data = await resp.json()
        // map backend fields to form
        setValue("title", data.title)
        setValue("description", data.description)
        setValue("country", data.country || "")
        setValue("state", data.state || "")
        setValue("county", data.county || "")
        setValue("bedrooms", data.bedrooms)
        setValue("bathrooms", data.bathrooms)
        setValue("maxGuests", data.maxGuests)
        setValue("pricePerNight", data.pricePerNight)
        setValue("amenities", typeof data.amenities === "string" ? JSON.parse(data.amenities || "[]") : data.amenities || [])
        setValue("rules", data.rules)
        setValue("swapOnly", data.swapOnly || false)
        
        // Load images
        const imageArray = typeof data.images === "string" ? JSON.parse(data.images || "[]") : data.images || []
        setImages(imageArray)
        setCoverImage(data.coverImage || 0)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load property")
      }
    }
    load()
  }, [id, setValue])

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (!user || user.role === "admin") return null

  const onSubmit = async (values: PropertyFormValues) => {
    if (!id) return
    setSubmitting(true)
    setError(null)
    try {
      const resp = await fetch(`http://localhost:5000/api/properties/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...values, images, coverImage }),
      })
      if (!resp.ok) {
        const data = await resp.json()
        throw new Error(data.message || "Failed to update property")
      }
      navigate(`/properties/${id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setSubmitting(false)
    }
  }

  const amenities = watch("amenities") || []

  const handleAmenityToggle = (amenity: string) => {
    const current = amenities || []
    if (current.includes(amenity)) setValue("amenities", current.filter((a) => a !== amenity))
    else setValue("amenities", [...current, amenity])
  }

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">Edit Property</h1>

        {error && <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-2xl shadow-lg p-8 space-y-8">
          <div>
            <h2 className="text-2xl font-bold mb-6">Property Images</h2>
            <ImageDropzone
              images={images}
              onImagesChange={setImages}
              coverImage={coverImage}
              onCoverImageChange={setCoverImage}
            />
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-6">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Property Title *</label>
                <input type="text" {...register("title")} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                {errors.title && <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description *</label>
                <textarea {...register("description")} rows={4} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>}
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-6">Location</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Country *</label>
                <select {...register("country")} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">Select a country</option>
                  {countries.map((c) => (
                    <option key={c.isoCode} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">State / Region *</label>
                <select {...register("state")} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">Select a state</option>
                  {states.map((s) => (
                    <option key={s.isoCode} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">County / City (optional)</label>
                <select {...register("county")} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">(optional) select county/city</option>
                  {counties.map((c) => (
                    <option key={c.id || `${c.latitude}-${c.longitude}`} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-6">Property Details</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Bedrooms</label>
                <input type="number" {...register("bedrooms", { valueAsNumber: true })} placeholder="Number of bedrooms" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Bathrooms</label>
                <input type="number" {...register("bathrooms", { valueAsNumber: true })} placeholder="Number of bathrooms" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Max Guests *</label>
                <input type="number" {...register("maxGuests", { valueAsNumber: true })} placeholder="Maximum number of guests" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Price Per Night (£) *</label>
                <input type="number" {...register("pricePerNight", { valueAsNumber: true })} placeholder="0.00" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
              </div>
            </div>
            
            <div className="mt-6">
              <label className="flex items-center gap-3 p-4 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  {...register("swapOnly")}
                  className="w-5 h-5 rounded"
                />
                <div>
                  <span className="font-medium">Swap Only Property</span>
                  <p className="text-sm text-gray-600">This property is only available for swaps, not for regular bookings</p>
                </div>
              </label>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-6">Amenities</h2>
            <div className="grid md:grid-cols-3 gap-3">
              {AMENITIES_LIST.map((amenity) => {
                const IconComponent = amenity.icon;
                return (
                  <label key={amenity.name} className="flex items-center gap-2 p-3 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input type="checkbox" checked={amenities.includes(amenity.name)} onChange={() => handleAmenityToggle(amenity.name)} className="w-4 h-4 rounded" />
                    <IconComponent size={18} className="text-gray-600 flex-shrink-0" />
                    <span className="text-sm font-medium">{amenity.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={submitting} className="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium">
            {submitting ? "Updating Property..." : "Update Property"}
          </button>
        </form>
      </div>
    </div>
  )
}
