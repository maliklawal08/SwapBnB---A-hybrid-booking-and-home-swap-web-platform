import { 
  Wifi, 
  ChefHat, 
  Snowflake, 
  Flame, 
  Shirt, 
  Wind, 
  Tv, 
  Waves, 
  Bath, 
  Dumbbell, 
  Car, 
  Trees, 
  Laptop, 
  PawPrint, 
  Cigarette, 
  Accessibility, 
  Utensils, 
  Coffee, 
  Wine, 
  Microwave,
  Refrigerator,
  Fan,
  ShowerHead,
  Droplets,
  Armchair,
  Bed,
  AlertCircle,
  Sparkles,
  Camera,
  Lock,
  Music,
  Baby
} from "lucide-react"

export interface Amenity {
  name: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  category: 'essentials' | 'features' | 'location' | 'safety' | 'accessibility'
}

export const AMENITIES_LIST: Amenity[] = [
  // Essentials
  { name: "WiFi", icon: Wifi, category: 'essentials' },
  { name: "Kitchen", icon: ChefHat, category: 'essentials' },
  { name: "Air Conditioning", icon: Snowflake, category: 'essentials' },
  { name: "Heating", icon: Flame, category: 'essentials' },
  { name: "Washer", icon: Wind, category: 'essentials' },
  { name: "Dryer", icon: Wind, category: 'essentials' },
  { name: "TV", icon: Tv, category: 'essentials' },
  { name: "Iron", icon: Shirt, category: 'essentials' },
  { name: "Hair Dryer", icon: Wind, category: 'essentials' },
  
  // Kitchen & Dining
  { name: "Refrigerator", icon: Refrigerator, category: 'essentials' },
  { name: "Microwave", icon: Microwave, category: 'essentials' },
  { name: "Coffee Maker", icon: Coffee, category: 'essentials' },
  { name: "Dishwasher", icon: Utensils, category: 'essentials' },
  { name: "Cooking Basics", icon: ChefHat, category: 'essentials' },
  { name: "Dining Table", icon: Utensils, category: 'essentials' },
  
  // Outdoor & Recreation
  { name: "Pool", icon: Waves, category: 'features' },
  { name: "Hot Tub", icon: Bath, category: 'features' },
  { name: "Gym", icon: Dumbbell, category: 'features' },
  { name: "Parking", icon: Car, category: 'location' },
  { name: "Outdoor Space", icon: Trees, category: 'location' },
  { name: "Patio", icon: Armchair, category: 'location' },
  { name: "BBQ Grill", icon: Flame, category: 'features' },
  
  // Work & Entertainment
  { name: "Workspace", icon: Laptop, category: 'essentials' },
  { name: "Sound System", icon: Music, category: 'features' },
  
  // Bedroom & Bathroom
  { name: "Bathtub", icon: Droplets, category: 'features' },
  { name: "Shower", icon: ShowerHead, category: 'essentials' },
  { name: "Bed Linens", icon: Bed, category: 'essentials' },
  { name: "Extra Pillows", icon: Bed, category: 'essentials' },
  
  // Cooling & Heating
  { name: "Ceiling Fan", icon: Fan, category: 'essentials' },
  { name: "Portable Heater", icon: Flame, category: 'essentials' },
  
  // Policies & Access
  { name: "Pet Friendly", icon: PawPrint, category: 'features' },
  { name: "Smoking Allowed", icon: Cigarette, category: 'features' },
  { name: "Wheelchair Accessible", icon: Accessibility, category: 'accessibility' },
  { name: "Family Friendly", icon: Baby, category: 'features' },
  
  // Safety & Security
  { name: "Security Cameras", icon: Camera, category: 'safety' },
  { name: "Fire Extinguisher", icon: AlertCircle, category: 'safety' },
  { name: "First Aid Kit", icon: AlertCircle, category: 'safety' },
  { name: "Lock on Bedroom", icon: Lock, category: 'safety' },
  
  // Extra Amenities
  { name: "Cleaning Products", icon: Sparkles, category: 'essentials' },
  { name: "Wine Glasses", icon: Wine, category: 'essentials' },
]

export const getAmenityIcon = (amenityName: string) => {
  const amenity = AMENITIES_LIST.find(a => a.name === amenityName)
  return amenity?.icon
}

export const getAmenitiesByCategory = (category: Amenity['category']) => {
  return AMENITIES_LIST.filter(a => a.category === category)
}
