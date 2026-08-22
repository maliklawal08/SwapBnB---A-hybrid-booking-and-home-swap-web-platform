"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { propertySchema, PropertyFormValues } from "../schema"
import { Country, State, City } from "country-state-city"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import ImageDropzone from "../components/ImageDropzone"
import { AMENITIES_LIST } from "../config/amenities"

export default function NewPropertyPage() {
  const navigate = useNavigate()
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
    defaultValues: {
      title: "",
      description: "",
      country: "",
      state: "",
      county: "",
      bedrooms: undefined,
      bathrooms: undefined,
      maxGuests: undefined,
      pricePerNight: undefined,
      amenities: [],
      rules: "",
      swapOnly: false,
    },
  });

  const amenities = watch("amenities");
  const [countries, setCountries] = useState<any[]>([])
  const [states, setStates] = useState<any[]>([])
  const [counties, setCounties] = useState<any[]>([])

  useEffect(() => {
    if (loading) return
    if (!user) {
      navigate("/login")
    } else if (user.role === "admin") {
      navigate("/admin")
    }
  }, [loading, user, navigate])

  useEffect(() => {
    const c = Country.getAllCountries()
    setCountries(c)
  }, [])

  // update states when country changes
  useEffect(() => {
    const countryVal = watch("country")
    if (!countryVal) {
      setStates([])
      setCounties([])
      return
    }
    const country = countries.find((cc) => cc.name === countryVal || cc.isoCode === countryVal)
    if (!country) {
      setStates([])
      setCounties([])
      return
    }
    const s = State.getStatesOfCountry(country.isoCode)
    setStates(s)
    setCounties([])
  }, [watch("country"), countries])

  // update counties (cities) when state changes
  useEffect(() => {
    const countryVal = watch("country")
    const stateVal = watch("state")
    if (!countryVal || !stateVal) {
      setCounties([])
      return
    }
    const country = countries.find((cc) => cc.name === countryVal || cc.isoCode === countryVal)
    if (!country) return
    const st = states.find((ss) => ss.name === stateVal || ss.isoCode === stateVal)
    if (!st) return
    const cts = City.getCitiesOfState(country.isoCode, st.isoCode)
    setCounties(cts)
  }, [watch("state"), countries, states])

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!user || user.role === "admin") {
    return null
  }


  const handleAmenityToggle = (amenity: string) => {
    const current = amenities || [];
    if (current.includes(amenity)) {
      setValue("amenities", current.filter((a) => a !== amenity));
    } else {
      setValue("amenities", [...current, amenity]);
    }
  };


  const onSubmit = async (values: PropertyFormValues) => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("http://localhost:5000/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...values,
          images,
          coverImage,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to create property");
      }
      const data = await response.json();
      navigate(`/properties/${data.id || data.property?.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">List a New Property</h1>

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
                <input
                  type="text"
                  {...register("title")}
                  placeholder="Beautiful beachfront villa"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                {errors.title && <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description *</label>
                <textarea
                  {...register("description")}
                  placeholder="Describe your property..."
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>}
              </div>

              {/* Property type removed for backend compatibility */}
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
                  {errors.country && <p className="text-red-600 text-sm mt-1">{errors.country.message}</p>}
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
                  {errors.state && <p className="text-red-600 text-sm mt-1">{errors.state.message}</p>}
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
                <input
                  type="number"
                  {...register("bedrooms", { valueAsNumber: true })}
                  placeholder="Number of bedrooms"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Bathrooms</label>
                <input
                  type="number"
                  {...register("bathrooms", { valueAsNumber: true })}
                  placeholder="Number of bathrooms"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Max Guests *</label>
                <input
                  type="number"
                  {...register("maxGuests", { valueAsNumber: true })}
                  placeholder="Maximum number of guests"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                {errors.maxGuests && <p className="text-red-600 text-sm mt-1">{errors.maxGuests.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Price Per Night (£) *</label>
                <input
                  type="number"
                  {...register("pricePerNight", { valueAsNumber: true })}
                  placeholder="0.00"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                {errors.pricePerNight && <p className="text-red-600 text-sm mt-1">{errors.pricePerNight.message}</p>}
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
                  <label
                    key={amenity.name}
                    className="flex items-center gap-2 p-3 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={amenities?.includes(amenity.name) || false}
                      onChange={() => handleAmenityToggle(amenity.name)}
                      className="w-4 h-4 rounded"
                    />
                    <IconComponent size={18} className="text-gray-600 flex-shrink-0" />
                    <span className="text-sm font-medium">{amenity.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
          >
            {submitting ? "Creating Property..." : "Create Property"}
          </button>
        </form>
      </div>
    </div>
  )
}
