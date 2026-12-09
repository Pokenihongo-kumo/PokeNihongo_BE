import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GachaItemRateSchema,
  GetGachaItemRateDetailSchema
} from '../entities/gacha-item-rate.entity'

// Create Schema

export const CreateGachaItemRateBodySchema = GachaItemRateSchema.pick({
  starType: true,
  rate: true
}).strict()

export type CreateGachaItemRateBody = z.infer<typeof CreateGachaItemRateBodySchema>

export class CreateGachaItemRateBodyDTO extends createZodDto(
  CreateGachaItemRateBodySchema
) {}

export const CreateGachaItemRateResSchema = resSchema(GachaItemRateSchema)

// Response DTOs

export type CreateGachaItemRateRes = z.infer<typeof CreateGachaItemRateResSchema>

export class CreateGachaItemRateResDTO extends createZodDto(
  CreateGachaItemRateResSchema
) {}

// Update Schema

export const UpdateGachaItemRateBodySchema =
  CreateGachaItemRateBodySchema.partial().strict()

export type UpdateGachaItemRateBody = z.infer<typeof UpdateGachaItemRateBodySchema>

export class UpdateGachaItemRateBodyDTO extends createZodDto(
  UpdateGachaItemRateBodySchema
) {}

export const UpdateGachaItemRateResSchema = CreateGachaItemRateResSchema

export type UpdateGachaItemRateRes = z.infer<typeof UpdateGachaItemRateResSchema>

export class UpdateGachaItemRateResDTO extends createZodDto(
  UpdateGachaItemRateResSchema
) {}

// Query Schema

export const GetGachaItemRateParamsSchema = z.object({
  gachaItemRateId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetGachaItemRateParams = z.infer<typeof GetGachaItemRateParamsSchema>

export class GetGachaItemRateParamsDTO extends createZodDto(
  GetGachaItemRateParamsSchema
) {}

export const GetGachaItemRateDetailResSchema = resSchema(GetGachaItemRateDetailSchema)

export type GetGachaItemRateDetailRes = z.infer<typeof GetGachaItemRateDetailResSchema>

export class GetGachaItemRateDetailResDTO extends createZodDto(
  GetGachaItemRateDetailResSchema
) {}
