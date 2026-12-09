import { PokemonSchema } from '@/modules/pokemon/entities/pokemon.entity'
import { GachaStarType } from '@prisma/client'
import { z } from 'zod'

// Base GachaItem Schema
export const GachaItemSchema = z.object({
  id: z.number(),
  bannerId: z.number(),
  pokemonId: z.number(),
  gachaItemRateId: z.number(),

  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  deletedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export type GachaItem = z.infer<typeof GachaItemSchema>

// ============ RANDOM API ============

export const GetRandomGachaItemTypeSchema = z.object({
  starType: z.nativeEnum(GachaStarType),
  typeIds: z.array(z.number()).default([])
})

export const GachaItemWithRelationsSchema = GachaItemSchema.extend({
  pokemon: PokemonSchema.pick({
    id: true,
    nameJp: true,
    nameTranslations: true,
    imageUrl: true,
    rarity: true
  }),
  gachaItemRate: z.object({
    id: z.number(),
    starType: z.nativeEnum(GachaStarType),
    rate: z.number()
  })
})

export type GachaItemFieldType = keyof z.infer<typeof GachaItemSchema>
export const GACHA_ITEM_FIELDS = Object.keys(
  GachaItemSchema.shape
) as GachaItemFieldType[]
