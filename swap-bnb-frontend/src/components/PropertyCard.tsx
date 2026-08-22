import { Link } from "react-router-dom"
import { Star, MapPin } from "lucide-react"

interface PropertyCardProps {
  property: {
    id: number
    title: string
    country?: string
    state?: string
    county?: string
    pricePerNight: number
    image?: string
    images?: string
    coverImage?: number
    rating?: number
    reviews?: number
  }
  // when false, renders non-clickable/card without Link
  link?: boolean
}

export default function PropertyCard({ property, link = true }: PropertyCardProps) {
  // Parse images and get cover image
  let imageUrl = null
  if (property.images) {
    try {
      const imagesArray = typeof property.images === 'string' ? JSON.parse(property.images) : property.images
      if (Array.isArray(imagesArray) && imagesArray.length > 0) {
        const coverIdx = property.coverImage || 0
        imageUrl = imagesArray[coverIdx] || imagesArray[0]
      }
    } catch (e) {
      console.error('Failed to parse images:', e)
    }
  }
  
  // Fallback to old image field
  if (!imageUrl && property.image) {
    imageUrl = property.image
  }
  
  const fullImageUrl = imageUrl ? `http://localhost:5000${imageUrl}` : null

  const location = [property.county, property.state, property.country].filter(Boolean).join(", ")
  const rating = property.rating || 4.8

  const CardInner = (
    <>
      <div className="relative w-full aspect-[5/4.5] bg-gray-200 overflow-hidden rounded-xl mb-3">
        {fullImageUrl ? (
          <img src={fullImageUrl} alt={property.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-gray-400">No Image</span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-xs  leading-tight truncate flex-1">{location}</h3>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Star size={12} className="text-black fill-black" />
            <span className="text-xs font-normal">{rating.toFixed(2)}</span>
          </div>
        </div>
        <p className="text-gray-500 text-sm truncate">{property.title}</p>
        <p className="text-xs mt-2">
          <span className="font-semibold text-black">£{property.pricePerNight}</span>
          <span className="text-gray-700 font-normal"> night</span>
        </p>
      </div>
    </>
  )

  if (!link) {
    return (
      <div className="group cursor-pointer">
        {CardInner}
      </div>
    )
  }

  return (
    <Link
      to={`/properties/${property.id}`}
      className="group block"
    >
      {CardInner}
    </Link>
  )
}
