import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetUserGachaPityDetailSchema,
  UserGachaPitySchema
} from '../entities/user-gacha-pity.entity'

// Create Schema

export const CreateUserGachaPityBodySchema = UserGachaPitySchema.pick({
  userId: true,
  pityCount: true,
  status: true
})
  .extend({
    userId: z.number().optional()
  })
  .strict()

export type CreateUserGachaPityBody = z.infer<typeof CreateUserGachaPityBodySchema>

export class CreateUserGachaPityBodyDTO extends createZodDto(
  CreateUserGachaPityBodySchema
) {}

export const CreateUserGachaPityResSchema = resSchema(UserGachaPitySchema)

// Response DTOs

export type CreateUserGachaPityRes = z.infer<typeof CreateUserGachaPityResSchema>

export class CreateUserGachaPityResDTO extends createZodDto(
  CreateUserGachaPityResSchema
) {}

// Update Schema

export const UpdateUserGachaPityBodySchema =
  CreateUserGachaPityBodySchema.partial().strict()

export type UpdateUserGachaPityBody = z.infer<typeof UpdateUserGachaPityBodySchema>

export class UpdateUserGachaPityBodyDTO extends createZodDto(
  UpdateUserGachaPityBodySchema
) {}

export const UpdateUserGachaPityResSchema = CreateUserGachaPityResSchema

export type UpdateUserGachaPityRes = z.infer<typeof UpdateUserGachaPityResSchema>

export class UpdateUserGachaPityResDTO extends createZodDto(
  UpdateUserGachaPityResSchema
) {}

// Query Schema

export const GetUserGachaPityParamsSchema = z.object({
  userGachaPityId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetUserGachaPityParams = z.infer<typeof GetUserGachaPityParamsSchema>

export class GetUserGachaPityParamsDTO extends createZodDto(
  GetUserGachaPityParamsSchema
) {}

export const GetUserGachaPityDetailResSchema = resSchema(GetUserGachaPityDetailSchema)

export type GetUserGachaPityDetailRes = z.infer<typeof GetUserGachaPityDetailResSchema>

export class GetUserGachaPityDetailResDTO extends createZodDto(
  GetUserGachaPityDetailResSchema
) {}
