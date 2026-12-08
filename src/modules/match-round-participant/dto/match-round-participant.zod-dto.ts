import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetMatchRoundParticipantDetailSchema,
  MatchRoundParticipantSchema
} from '../entities/match-round-participant.entity'

// Create Schema

export const CreateMatchRoundParticipantBodySchema = MatchRoundParticipantSchema.pick({
  matchParticipantId: true,
  matchRoundId: true,
  selectedUserPokemonId: true
}).strict()

export type CreateMatchRoundParticipantBody = z.infer<
  typeof CreateMatchRoundParticipantBodySchema
>

export class CreateMatchRoundParticipantBodyDTO extends createZodDto(
  CreateMatchRoundParticipantBodySchema
) {}

export const CreateMatchRoundParticipantResSchema = resSchema(MatchRoundParticipantSchema)

// Response DTOs
export type CreateMatchRoundParticipantRes = z.infer<
  typeof CreateMatchRoundParticipantResSchema
>

export class CreateMatchRoundParticipantResDTO extends createZodDto(
  CreateMatchRoundParticipantResSchema
) {}

// Update Schema

export const UpdateMatchRoundParticipantBodySchema = MatchRoundParticipantSchema.pick({
  matchParticipantId: true,
  matchRoundId: true,
  selectedUserPokemonId: true,
  endTimeSelected: true,
  status: true
})
  .partial()
  .strict()

export type UpdateMatchRoundParticipantBody = z.infer<
  typeof UpdateMatchRoundParticipantBodySchema
>

export class UpdateMatchRoundParticipantBodyDTO extends createZodDto(
  UpdateMatchRoundParticipantBodySchema
) {}

export const ChoosePokemonMatchRoundParticipantBodySchema = z.object({
  pokemonId: z.number()
})

export type ChoosePokemonMatchRoundParticipantBody = z.infer<
  typeof ChoosePokemonMatchRoundParticipantBodySchema
>

export class ChoosePokemonMatchRoundParticipantBodyDTO extends createZodDto(
  ChoosePokemonMatchRoundParticipantBodySchema
) {}

export const UpdateMatchRoundParticipantResSchema = CreateMatchRoundParticipantResSchema

export type UpdateMatchRoundParticipantRes = z.infer<
  typeof UpdateMatchRoundParticipantResSchema
>

export class UpdateMatchRoundParticipantResDTO extends createZodDto(
  UpdateMatchRoundParticipantResSchema
) {}

// Query Schema

export const GetMatchRoundParticipantParamsSchema = z.object({
  matchRoundParticipantId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetMatchRoundParticipantParams = z.infer<
  typeof GetMatchRoundParticipantParamsSchema
>

export class GetMatchRoundParticipantParamsDTO extends createZodDto(
  GetMatchRoundParticipantParamsSchema
) {}

export const GetMatchRoundParticipantByRoundParamsSchema = z.object({
  matchRoundId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetMatchRoundByRoundParams = z.infer<
  typeof GetMatchRoundParticipantByRoundParamsSchema
>

export class GetMatchRoundByRoundParamsDTO extends createZodDto(
  GetMatchRoundParticipantByRoundParamsSchema
) {}

export const GetMatchRoundParticipantDetailResSchema = resSchema(
  GetMatchRoundParticipantDetailSchema
)

export type GetMatchRoundParticipantDetailRes = z.infer<
  typeof GetMatchRoundParticipantDetailResSchema
>

export class GetMatchRoundParticipantDetailResDTO extends createZodDto(
  GetMatchRoundParticipantDetailResSchema
) {}
