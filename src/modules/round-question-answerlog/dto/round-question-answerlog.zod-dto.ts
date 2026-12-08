import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetRoundQuestionsAnswerLogDetailSchema,
  RoundQuestionsAnswerLogSchema
} from '../entities/round-question-answerlog.entity'

// Create Schema

export const CreateRoundQuestionsAnswerLogBodySchema = RoundQuestionsAnswerLogSchema.pick(
  {
    roundQuestionId: true,
    answerId: true,
    isCorrect: true,
    timeAnswerMs: true,
    pointsEarned: true
  }
)

  .strict()

export type CreateRoundQuestionsAnswerLogBody = z.infer<
  typeof CreateRoundQuestionsAnswerLogBodySchema
>

export class CreateRoundQuestionsAnswerLogBodyDTO extends createZodDto(
  CreateRoundQuestionsAnswerLogBodySchema
) {}

export const CreateRoundQuestionsAnswerLogResSchema = resSchema(
  RoundQuestionsAnswerLogSchema
)

// Response DTOs
export type CreateRoundQuestionsAnswerLogRes = z.infer<
  typeof CreateRoundQuestionsAnswerLogResSchema
>

export class CreateRoundQuestionsAnswerLogResDTO extends createZodDto(
  CreateRoundQuestionsAnswerLogResSchema
) {}

// Update Schema

export const UpdateRoundQuestionsAnswerLogBodySchema =
  CreateRoundQuestionsAnswerLogBodySchema.partial().strict()

export type UpdateRoundQuestionsAnswerLogBody = z.infer<
  typeof UpdateRoundQuestionsAnswerLogBodySchema
>

export class UpdateRoundQuestionsAnswerLogBodyDTO extends createZodDto(
  UpdateRoundQuestionsAnswerLogBodySchema
) {}

export const UpdateRoundQuestionsAnswerLogResSchema =
  CreateRoundQuestionsAnswerLogResSchema

export type UpdateRoundQuestionsAnswerLogRes = z.infer<
  typeof UpdateRoundQuestionsAnswerLogResSchema
>

export class UpdateRoundQuestionsAnswerLogResDTO extends createZodDto(
  UpdateRoundQuestionsAnswerLogResSchema
) {}

// Query Schema

export const GetRoundQuestionsAnswerLogParamsSchema = z.object({
  roundQuestionsAnswerLogId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetRoundQuestionsAnswerLogParams = z.infer<
  typeof GetRoundQuestionsAnswerLogParamsSchema
>

export class GetRoundQuestionsAnswerLogParamsDTO extends createZodDto(
  GetRoundQuestionsAnswerLogParamsSchema
) {}

export const GetRoundQuestionsAnswerLogDetailResSchema = resSchema(
  GetRoundQuestionsAnswerLogDetailSchema
)

export type GetRoundQuestionsAnswerLogDetailRes = z.infer<
  typeof GetRoundQuestionsAnswerLogDetailResSchema
>

export class GetRoundQuestionsAnswerLogDetailResDTO extends createZodDto(
  GetRoundQuestionsAnswerLogDetailResSchema
) {}
