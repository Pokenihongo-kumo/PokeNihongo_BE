import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { PokemonSchema } from '@/modules/pokemon/entities/pokemon.entity'
import { ShopBannerSchema } from '@/modules/shop-banner/entities/shop-banner.entity'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import { ShopItemSchema } from '../entities/shop-item.entity'

// Create Schema

export const CreateShopItemBodySchema = ShopItemSchema.pick({
  shopBannerId: true,
  pokemonId: true,
  price: true,
  purchaseLimit: true,
  isActive: true
}).strict()

export type CreateShopItemBody = z.infer<typeof CreateShopItemBodySchema>

export class CreateShopItemBodyDTO extends createZodDto(CreateShopItemBodySchema) {}

export const CreateWithListItemBodySchema = z.object({
  items: z.array(CreateShopItemBodySchema).min(1, 'At least one item is required')
})

export type CreateWithListItemBody = z.infer<typeof CreateWithListItemBodySchema>

export class CreateWithListItemBodyDTO extends createZodDto(
  CreateWithListItemBodySchema
) {}

export const CreateShopItemResSchema = resSchema(ShopItemSchema)

// Response DTOs

export type CreateShopItemRes = z.infer<typeof CreateShopItemResSchema>

export class CreateShopItemResDTO extends createZodDto(CreateShopItemResSchema) {}

export const CreateWithListItemResSchema = resSchema(z.array(ShopItemSchema))

export type CreateWithListItemRes = z.infer<typeof CreateWithListItemResSchema>

export class CreateWithListItemResDTO extends createZodDto(CreateWithListItemResSchema) {}

// Update Schema

export const UpdateShopItemBodySchema = CreateShopItemBodySchema.extend({
  purchasedCount: z.number().min(0).optional()
})
  .partial()
  .strict()

export type UpdateShopItemBody = z.infer<typeof UpdateShopItemBodySchema>

export class UpdateShopItemBodyDTO extends createZodDto(UpdateShopItemBodySchema) {}

export const UpdateShopItemResSchema = CreateShopItemResSchema

export type UpdateShopItemRes = z.infer<typeof UpdateShopItemResSchema>

export class UpdateShopItemResDTO extends createZodDto(UpdateShopItemResSchema) {}

export const UpdateShopItemWithIdSchema = z
  .object({
    id: z.number().int().positive(),
    shopBannerId: z.number().optional(),
    pokemonId: z.number().optional(),
    price: z.number().min(0).optional(),
    purchaseLimit: z.number().min(0).nullable().optional(),
    isActive: z.boolean().optional(),
    purchasedCount: z.number().min(0).optional()
  })
  .strict()

export const UpdateWithListItemBodySchema = z.object({
  items: z.array(UpdateShopItemWithIdSchema).min(1)
})

export type UpdateWithListItemBody = z.infer<typeof UpdateWithListItemBodySchema>

export class UpdateWithListItemBodyDTO extends createZodDto(
  UpdateWithListItemBodySchema
) {}

export const UpdateWithListItemResSchema = resSchema(z.array(ShopItemSchema))

export type UpdateWithListItemRes = z.infer<typeof UpdateWithListItemResSchema>

export class UpdateWithListItemResDTO extends createZodDto(UpdateWithListItemResSchema) {}

export const GetRamdomAmountShopItemBodySchema = z
  .object({
    amount: z.coerce.number().min(1).optional().nullable(),
    shopBannerId: z.coerce.number()
  })
  .strict()

export type GetRamdomAmountShopItemBody = z.infer<
  typeof GetRamdomAmountShopItemBodySchema
>

export class GetRamdomAmountShopItemBodyDTO extends createZodDto(
  GetRamdomAmountShopItemBodySchema
) {}

export const GetRandomShopItemResSchema = resSchema(
  z.array(
    z.object({
      shopBannerId: z.number(),
      pokemonId: z.number(),
      price: z.number(),
      purchaseLimit: z.number(),
      isActive: z.boolean(),
      // Trả kèm thông tin Pokemon
      pokemon: PokemonSchema,

      isHas: z.boolean()
    })
  )
)

export type GetRandomShopItemRes = z.infer<typeof GetRandomShopItemResSchema>

export class GetRandomShopItemResDTO extends createZodDto(GetRandomShopItemResSchema) {}

// Query Schema

export const GetShopItemParamsSchema = z.object({
  shopItemId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetShopItemParams = z.infer<typeof GetShopItemParamsSchema>

export class GetShopItemParamsDTO extends createZodDto(GetShopItemParamsSchema) {}

// An item with its banner and pokemon. It lives here and not in the entity:
// the banner entity builds on ShopItemSchema, so the entity cannot import it
export const ShopItemWithRelationsSchema = ShopItemSchema.extend({
  shopBanner: ShopBannerSchema.optional(),
  pokemon: PokemonSchema.optional()
})

export type ShopItemWithRelations = z.infer<typeof ShopItemWithRelationsSchema>

export const GetShopItemDetailResSchema = resSchema(ShopItemWithRelationsSchema)

export type GetShopItemDetailRes = z.infer<typeof GetShopItemDetailResSchema>

export class GetShopItemDetailResDTO extends createZodDto(GetShopItemDetailResSchema) {}
