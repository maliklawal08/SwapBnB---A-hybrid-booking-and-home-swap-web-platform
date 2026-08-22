"use client"

interface Property {
  id: number
  title: string
  city: string
  country: string
  bedrooms: number
  guests_capacity: number
}

interface PropertySelectorProps {
  properties: Property[]
  selectedId: number | null
  onSelect: (id: number) => void
}

export function PropertySelector({ properties, selectedId, onSelect }: PropertySelectorProps) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {properties.map((property) => (
        <div
          key={property.id}
          onClick={() => onSelect(property.id)}
          className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
            selectedId === property.id ? "border-red-600 bg-red-50" : "border-gray-300 hover:border-gray-400"
          }`}
        >
          <h3 className="font-bold">{property.title}</h3>
          <p className="text-sm text-gray-600">
            {property.city}, {property.country}
          </p>
          <p className="text-xs text-gray-600 mt-2">
            {property.bedrooms} bed • {property.guests_capacity} guests
          </p>
        </div>
      ))}
    </div>
  )
}
