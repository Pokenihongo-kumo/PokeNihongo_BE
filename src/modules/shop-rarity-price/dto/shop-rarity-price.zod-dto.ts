import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetShopRarityPriceDetailSchema,
  ShopRarityPriceSchema
} from '../entities/shop-rarity-price.entity'

// Create Schema

export const CreateShopRarityPriceBodySchema = ShopRarityPriceSchema.pick({
  rarity: true,
  price: true
}).strict()

export type CreateShopRarityPriceBody = z.infer<typeof CreateShopRarityPriceBodySchema>

export class CreateShopRarityPriceBodyDTO extends createZodDto(
  CreateShopRarityPriceBodySchema
) {}

export const CreateShopRarityPriceResSchema = resSchema(ShopRarityPriceSchema)

// Response DTOs

export type CreateShopRarityPriceRes = z.infer<typeof CreateShopRarityPriceResSchema>

export class CreateShopRarityPriceResDTO extends createZodDto(
  CreateShopRarityPriceResSchema
) {}

// Update Schema

export const UpdateShopRarityPriceBodySchema = CreateShopRarityPriceBodySchema.extend({
  isChangeAllShopPreview: z.boolean().default(false)
})
  .partial()
  .strict()

export type UpdateShopRarityPriceBody = z.infer<typeof UpdateShopRarityPriceBodySchema>

export class UpdateShopRarityPriceBodyDTO extends createZodDto(
  UpdateShopRarityPriceBodySchema
) {}

export const UpdateShopRarityPriceResSchema = CreateShopRarityPriceResSchema

export type UpdateShopRarityPriceRes = z.infer<typeof UpdateShopRarityPriceResSchema>

export class UpdateShopRarityPriceResDTO extends createZodDto(
  UpdateShopRarityPriceResSchema
) {}

// Query Schema

export const GetShopRarityPriceParamsSchema = z.object({
  shopRarityPriceId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetShopRarityPriceParams = z.infer<typeof GetShopRarityPriceParamsSchema>

export class GetShopRarityPriceParamsDTO extends createZodDto(
  GetShopRarityPriceParamsSchema
) {}

export const GetShopRarityPriceDetailResSchema = resSchema(GetShopRarityPriceDetailSchema)

export type GetShopRarityPriceDetailRes = z.infer<
  typeof GetShopRarityPriceDetailResSchema
>

export class GetShopRarityPriceDetailResDTO extends createZodDto(
  GetShopRarityPriceDetailResSchema
) {}
