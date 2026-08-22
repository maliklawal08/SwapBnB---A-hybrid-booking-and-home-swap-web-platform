import { z } from "zod";

export const propertySchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  country: z.string().min(1, "Country is required"),
  state: z.string().min(1, "State is required"),
  county: z.string().optional(),
  bedrooms: z.number().int().min(0).optional(),
  bathrooms: z.number().int().min(0).optional(),
  maxGuests: z.number().int().min(1, "At least 1 guest").optional(),
  pricePerNight: z.number().min(1, "Price per night is required"),
  amenities: z.array(z.string()).optional(),
  rules: z.string().optional(),
  swapOnly: z.boolean().optional(),
});

export type PropertyFormValues = z.infer<typeof propertySchema>;
