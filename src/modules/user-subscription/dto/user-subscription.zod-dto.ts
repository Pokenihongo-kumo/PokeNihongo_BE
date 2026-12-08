import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetUserSubscriptionDetailSchema,
  UserSubscriptionSchema
} from '../entities/user-subscription.entity'

// Create Schema

export const CreateUserSubscriptionBodySchema = UserSubscriptionSchema.pick({
  subscriptionPlanId: true,
  invoiceId: true
})

  .strict()

export type CreateUserSubscriptionBody = z.infer<typeof CreateUserSubscriptionBodySchema>

export class CreateUserSubscriptionBodyDTO extends createZodDto(
  CreateUserSubscriptionBodySchema
) {}

export const CreateUserSubscriptionResSchema = resSchema(UserSubscriptionSchema)

// Response DTOs

export type CreateUserSubscriptionRes = z.infer<typeof CreateUserSubscriptionResSchema>

export class CreateUserSubscriptionResDTO extends createZodDto(
  CreateUserSubscriptionResSchema
) {}

// Update Schema

export const UpdateUserSubscriptionBodySchema = UserSubscriptionSchema.pick({
  startDate: true,
  expiresAt: true,
  status: true
})
  .partial()
  .strict()

export type UpdateUserSubscriptionBody = z.infer<typeof UpdateUserSubscriptionBodySchema>

export class UpdateUserSubscriptionBodyDTO extends createZodDto(
  UpdateUserSubscriptionBodySchema
) {}

export const UpdateUserSubscriptionResSchema = CreateUserSubscriptionResSchema

export type UpdateUserSubscriptionRes = z.infer<typeof UpdateUserSubscriptionResSchema>

export class UpdateUserSubscriptionResDTO extends createZodDto(
  UpdateUserSubscriptionResSchema
) {}

// Query Schema

export const GetUserSubscriptionParamsSchema = z.object({
  userSubscriptionId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetUserSubscriptionParams = z.infer<typeof GetUserSubscriptionParamsSchema>

export class GetUserSubscriptionParamsDTO extends createZodDto(
  GetUserSubscriptionParamsSchema
) {}

export const GetUserSubscriptionDetailResSchema = resSchema(
  GetUserSubscriptionDetailSchema
)

export type GetUserSubscriptionDetailRes = z.infer<
  typeof GetUserSubscriptionDetailResSchema
>

export class GetUserSubscriptionDetailResDTO extends createZodDto(
  GetUserSubscriptionDetailResSchema
) {}
