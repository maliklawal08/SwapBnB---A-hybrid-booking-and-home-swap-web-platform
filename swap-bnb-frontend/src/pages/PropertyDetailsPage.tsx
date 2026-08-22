"use client";

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Star, MapPin, Users, Bed, Bath } from "lucide-react";
import AvailabilityCalendar from "../components/AvailabilityCalendar";
import { getAmenityIcon } from "../config/amenities";

interface Property {
  id: number;
  userId?: number;
  title: string;
  description: string;
  // Backend sends a single `location` string; split into city/country if needed
  address?: string;
  city?: string;
  country?: string;
  state?: string;
  price_per_night: number;
  bedrooms: number;
  bathrooms: number;
  guests_capacity: number;
  amenities: string[];
  image?: string;
  images?: string[];
  coverImage?: number;
  swapOnly?: boolean;
}

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [property, setProperty] = useState<Property | null>(null);
  const [availability, setAvailability] = useState<
    Array<{ start: string; end: string; type?: string }>
  >([]);
  const [reviews, setReviews] = useState<Array<{ id: number; reviewerName: string; rating: number; comment?: string; createdAt: string }>>([])
  const [avgRating, setAvgRating] = useState(0)
  const [totalReviews, setTotalReviews] = useState(0)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProperty() {
      try {
        const response = await fetch(
          `http://localhost:5000/api/properties/${id}`
        );
        if (!response.ok) throw new Error("Property not found");
        const raw = await response.json();

        const mapped: Property = {
          id: raw.id,
          userId: raw.userId,
          title: raw.title,
          description: raw.description,
          address: `${raw.state},${raw.country}` || raw.address || "",
          city: raw.county || undefined,
          state: raw.state || undefined,
          country: raw.country || undefined,
          price_per_night: raw.pricePerNight ?? raw.price_per_night ?? 0,
          bedrooms: raw.bedrooms ?? 0,
          bathrooms: raw.bathrooms ?? 0,
          guests_capacity: raw.maxGuests ?? raw.guests_capacity ?? 0,
          image: raw.image || undefined,
          images: typeof raw.images === "string" ? JSON.parse(raw.images || "[]") : raw.images || [],
          coverImage: raw.coverImage || 0,
          swapOnly: raw.swapOnly || false,
          amenities:
            typeof raw.amenities === "string"
              ? JSON.parse(raw.amenities || "[]")
              : raw.amenities || [],
        };

        setProperty(mapped);
        // fetch availability for this property
        try {
          const ar = await fetch(
            `http://localhost:5000/api/properties/${id}/availability`
          );
          if (ar.ok) {
            const data = await ar.json();
            setAvailability(data || []);
          }
        } catch (e) {
          console.error("Failed to load availability", e);
        }

        try {
          const pr = await fetch(`http://localhost:5000/api/reviews/property/${id}`)
          if (pr.ok) {
            const data = await pr.json()
            setReviews(data.reviews || [])
            setAvgRating(data.avgRating || 0)
            setTotalReviews(data.total || 0)
          }
        } catch (reviewErr) {
          console.error("Failed to load reviews", reviewErr)
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load property"
        );
      } finally {
        setLoading(false);
      }
    }

    loadProperty();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading property...</p>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Property Not Found</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link
            to="/search"
            className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
          >
            Back to Search
          </Link>
        </div>
      </div>
    );
  }

  // Get cover image or fallback
  const getCoverImage = () => {
    if (property.images && property.images.length > 0) {
      return property.images[property.coverImage || 0]
    }
    return property.image
  }

  const coverImage = getCoverImage()

  return (
    <div className="bg-white">
      {/* Hero Image */}
      <div className="w-full h-96 bg-gray-200 flex items-center justify-center overflow-hidden">
        {coverImage ? (
          <img 
            src={`http://localhost:5000${coverImage}`} 
            alt={property.title} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center">
            <div className="text-6xl mb-2">🏠</div>
            <p className="text-gray-600">No image available</p>
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2">
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl md:text-4xl font-bold">
                {property.title}
              </h1>
              {property.swapOnly && (
                <span className="bg-blue-100 text-blue-800 text-sm font-semibold px-3 py-1 rounded-full flex-shrink-0 ml-4">
                  Swap Only
                </span>
              )}
            </div>
            <div className="flex items-center gap-8 text-gray-600 mb-12 pb-12 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <MapPin size={20} />
                {property.state}, {property.country}
              </div>
              <div className="flex items-center gap-2">
                <Star size={20} className="fill-yellow-400 text-yellow-400" />
                {avgRating ? avgRating.toFixed(1) : "New"} ({totalReviews} reviews)
              </div>
            </div>

            {/* Image Gallery */}
            {property.images && property.images.length > 1 && (
              <div className="mb-12 pb-12 border-b border-gray-200">
                <h2 className="text-2xl font-bold mb-6">Photos</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {property.images.map((img, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={`http://localhost:5000${img}`}
                        alt={`${property.title} - Photo ${idx + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      {idx === property.coverImage && (
                        <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold">
                          Cover
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-4 gap-4 mb-12 pb-12 border-b border-gray-200">
              <div className="text-center">
                <Bed className="w-6 h-6 mx-auto mb-2 text-red-600" />
                <div className="font-bold">{property.bedrooms}</div>
                <div className="text-sm text-gray-600">Bedrooms</div>
              </div>
              <div className="text-center">
                <Bath className="w-6 h-6 mx-auto mb-2 text-red-600" />
                <div className="font-bold">{property.bathrooms}</div>
                <div className="text-sm text-gray-600">Bathrooms</div>
              </div>
              <div className="text-center">
                <Users className="w-6 h-6 mx-auto mb-2 text-red-600" />
                <div className="font-bold">{property.guests_capacity}</div>
                <div className="text-sm text-gray-600">Guests</div>
              </div>
              <div className="text-center">
                <div className="font-bold">{property.amenities.length}</div>
                <div className="text-sm text-gray-600">Amenities</div>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-4">About this place</h2>
              <p className="text-gray-600 leading-relaxed">
                {property.description}
              </p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6">Amenities</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {property.amenities.map((amenity) => {
                  const IconComponent = getAmenityIcon(amenity);
                  return (
                    <div key={amenity} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      {IconComponent ? (
                        <IconComponent size={24} className="text-red-600 flex-shrink-0" />
                      ) : (
                        <span className="text-red-600 text-xl">✓</span>
                      )}
                      <span className="font-medium">{amenity}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6">Guest reviews</h2>
              {reviews.length === 0 ? (
                <p className="text-gray-500">No reviews yet. Be the first to stay.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.slice(0, 6).map((review) => (
                    <div key={review.id} className="border rounded-xl p-4">
                      <div className="flex items-center gap-2 text-yellow-500">
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star key={idx} size={16} className="fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <p className="mt-2 text-gray-700">{review.comment || "No comment left."}</p>
                      <p className="mt-2 text-sm text-gray-500">— {review.reviewerName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="bg-white rounded-2xl shadow-lg p-8 sticky top-24">
              <div className="mb-6">
                <div className="text-3xl md:text-4xl font-bold mb-2">
                  £{property.price_per_night}
                  <span className="text-lg text-gray-600 font-normal">
                    {" "}
                    per night
                  </span>
                </div>
              </div>
              {user && property.userId === user.id ? (
                <>
                  <Link
                    to={`/properties/${property.id}/edit`}
                    className="w-full block text-center bg-gray-800 text-white py-3 rounded-lg hover:bg-gray-900 font-medium mb-4"
                  >
                    Edit Property
                  </Link>
                  <Link
                    to={`/swaps/propose?proposerPropertyId=${property.id}`}
                    className="w-full block text-center bg-gray-200 text-gray-800 hover:bg-gray-300 px-4 py-3 rounded-lg font-medium"
                  >
                    Propose Swap
                  </Link>
                </>
              ) : (
                <>
                  {!property.swapOnly && (
                    <Link
                      to={`/bookings/new?property=${property.id}`}
                      className="w-full block text-center bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 font-medium mb-4"
                    >
                      Book Now
                    </Link>
                  )}
                  <Link
                    to={`/swaps/propose?targetPropertyId=${property.id}`}
                    className="w-full block text-center bg-gray-200 text-gray-800 hover:bg-gray-300 px-4 py-3 rounded-lg font-medium"
                  >
                    Propose Swap
                  </Link>
                </>
              )}

              <div className="mt-12">
                <h2 className="text-2xl font-bold mb-4">Availability</h2>
                <AvailabilityCalendar ranges={availability} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
