import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  SubscriptionPlanWithRelationsSchema,
  SubscriptionPlanSchema
} from '../entities/subscription-plan.entity'

// Create Schema

export const CreateSubscriptionPlanBodySchema = SubscriptionPlanSchema.pick({
  subscriptionId: true,
  isActive: true,
  price: true,
  type: true,
  durationInDays: true
}).strict()

export type CreateSubscriptionPlanBody = z.infer<typeof CreateSubscriptionPlanBodySchema>

export class CreateSubscriptionPlanBodyDTO extends createZodDto(
  CreateSubscriptionPlanBodySchema
) {}

export const CreateSubscriptionPlanResSchema = resSchema(SubscriptionPlanSchema)

// Response DTOs

export type CreateSubscriptionPlanRes = z.infer<typeof CreateSubscriptionPlanResSchema>

export class CreateSubscriptionPlanResDTO extends createZodDto(
  CreateSubscriptionPlanResSchema
) {}

// Update Schema

export const UpdateSubscriptionPlanBodySchema =
  CreateSubscriptionPlanBodySchema.partial().strict()

export type UpdateSubscriptionPlanBody = z.infer<typeof UpdateSubscriptionPlanBodySchema>

export class UpdateSubscriptionPlanBodyDTO extends createZodDto(
  UpdateSubscriptionPlanBodySchema
) {}

export const UpdateSubscriptionPlanResSchema = CreateSubscriptionPlanResSchema

export type UpdateSubscriptionPlanRes = z.infer<typeof UpdateSubscriptionPlanResSchema>

export class UpdateSubscriptionPlanResDTO extends createZodDto(
  UpdateSubscriptionPlanResSchema
) {}

// Query Schema

export const GetSubscriptionPlanParamsSchema = z.object({
  subscriptionPlanId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetSubscriptionPlanParams = z.infer<typeof GetSubscriptionPlanParamsSchema>

export class GetSubscriptionPlanParamsDTO extends createZodDto(
  GetSubscriptionPlanParamsSchema
) {}

export const GetDiscountBySubPlanResSchema = resSchema(
  z.object({
    availablePokeCoins: z.number(),
    maxPokeCoinsCanUse: z.number(),
    maxDiscountAllowed: z.number()
  })
)

export type GetDiscountBySubPlanRes = z.infer<typeof GetDiscountBySubPlanResSchema>

export class GetDiscountBySubPlanResDTO extends createZodDto(
  GetDiscountBySubPlanResSchema
) {}

export const GetSubscriptionPlanDetailResSchema = resSchema(
  SubscriptionPlanWithRelationsSchema
)

export type GetSubscriptionPlanDetailRes = z.infer<
  typeof GetSubscriptionPlanDetailResSchema
>

export class GetSubscriptionPlanDetailResDTO extends createZodDto(
  GetSubscriptionPlanDetailResSchema
) {}
