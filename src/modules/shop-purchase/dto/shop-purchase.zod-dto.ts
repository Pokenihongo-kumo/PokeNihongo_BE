import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  ShopPurchaseWithRelationsSchema,
  ShopPurchaseSchema
} from '../entities/shop-purchase.entity'

// Create Schema

export const CreateShopPurchaseBodySchema = ShopPurchaseSchema.pick({
  shopItemId: true,
  quantity: true
}).strict()

export type CreateShopPurchaseBody = z.infer<typeof CreateShopPurchaseBodySchema>

export class CreateShopPurchaseBodyDTO extends createZodDto(
  CreateShopPurchaseBodySchema
) {}

export const CreateShopPurchaseResSchema = resSchema(ShopPurchaseSchema)

// Response DTOs

export type CreateShopPurchaseRes = z.infer<typeof CreateShopPurchaseResSchema>

export class CreateShopPurchaseResDTO extends createZodDto(CreateShopPurchaseResSchema) {}

// Update Schema

export const UpdateShopPurchaseBodySchema = CreateShopPurchaseBodySchema.extend({})
  .partial()
  .strict()

export type UpdateShopPurchaseBody = z.infer<typeof UpdateShopPurchaseBodySchema>

export class UpdateShopPurchaseBodyDTO extends createZodDto(
  UpdateShopPurchaseBodySchema
) {}

export const UpdateShopPurchaseResSchema = CreateShopPurchaseResSchema

export type UpdateShopPurchaseRes = z.infer<typeof UpdateShopPurchaseResSchema>

export class UpdateShopPurchaseResDTO extends createZodDto(UpdateShopPurchaseResSchema) {}

// Query Schema

export const GetShopPurchaseParamsSchema = z.object({
  shopPurchaseId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetShopPurchaseParams = z.infer<typeof GetShopPurchaseParamsSchema>

export class GetShopPurchaseParamsDTO extends createZodDto(GetShopPurchaseParamsSchema) {}

export const GetShopPurchaseListResSchema = resSchema(
  z.array(ShopPurchaseWithRelationsSchema)
)

export type GetShopPurchaseListRes = z.infer<typeof GetShopPurchaseListResSchema>

export class GetShopPurchaseListResDTO extends createZodDto(
  GetShopPurchaseListResSchema
) {}

export const GetShopPurchaseDetailResSchema = resSchema(ShopPurchaseWithRelationsSchema)

export type GetShopPurchaseDetailRes = z.infer<typeof GetShopPurchaseDetailResSchema>

export class GetShopPurchaseDetailResDTO extends createZodDto(
  GetShopPurchaseDetailResSchema
) {}
