import { z } from 'zod'

// Base GachaPurchase Schema
export const GachaPurchaseSchema = z.object({
  id: z.number(),
  userId: z.number(),
  bannerId: z.number(),
  walletTransId: z.number().nullable(),
  rollCount: z.number().min(1),
  totalCost: z.number().min(0),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  deletedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

// Type exports
export type GachaPurchase = z.infer<typeof GachaPurchaseSchema>

// Field for query
export type GachaPurchaseFieldType = keyof z.infer<typeof GachaPurchaseSchema>
export const SHOP_PURCHASE_FIELDS = Object.keys(
  GachaPurchaseSchema.shape
) as GachaPurchaseFieldType[]
