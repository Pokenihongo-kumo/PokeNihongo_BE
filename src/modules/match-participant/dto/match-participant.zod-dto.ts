import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetMatchParticipantDetailSchema,
  MatchParticipantSchema
} from '../entities/match-participant.entity'

// Create Schema

export const CreateMatchParticipantBodySchema = MatchParticipantSchema.pick({
  matchId: true,
  userId: true
}).strict()

export type CreateMatchParticipantBody = z.infer<typeof CreateMatchParticipantBodySchema>

export class CreateMatchParticipantBodyDTO extends createZodDto(
  CreateMatchParticipantBodySchema
) {}

export const CreateMatchParticipantResSchema = resSchema(MatchParticipantSchema)

// Response DTOs

export type CreateMatchParticipantRes = z.infer<typeof CreateMatchParticipantResSchema>

export class CreateMatchParticipantResDTO extends createZodDto(
  CreateMatchParticipantResSchema
) {}

// Update Schema

export const UpdateMatchParticipantBodySchema = CreateMatchParticipantBodySchema.extend({
  hasAccepted: z.boolean().nullable()
})
  .partial()
  .strict()

export type UpdateMatchParticipantBody = z.infer<typeof UpdateMatchParticipantBodySchema>

export class UpdateMatchParticipantBodyDTO extends createZodDto(
  UpdateMatchParticipantBodySchema
) {}

// Query Schema

export const GetMatchParticipantParamsSchema = z.object({
  matchParticipantId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetMatchParticipantParams = z.infer<typeof GetMatchParticipantParamsSchema>

export class GetMatchParticipantParamsDTO extends createZodDto(
  GetMatchParticipantParamsSchema
) {}

export const GetMatchParticipantDetailResSchema = resSchema(
  GetMatchParticipantDetailSchema
)

export type GetMatchParticipantDetailRes = z.infer<
  typeof GetMatchParticipantDetailResSchema
>

export class GetMatchParticipantDetailResDTO extends createZodDto(
  GetMatchParticipantDetailResSchema
) {}
