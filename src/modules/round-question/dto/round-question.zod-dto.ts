import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetRoundQuestionDetailSchema,
  RoundQuestionSchema
} from '../entities/round-question.entity'

// Create Schema

export const CreateRoundQuestionBodySchema = RoundQuestionSchema.pick({
  matchRoundParticipantId: true,
  questionBankId: true,
  orderNumber: true
})

  .strict()

export type CreateRoundQuestionBody = z.infer<typeof CreateRoundQuestionBodySchema>

export class CreateRoundQuestionBodyDTO extends createZodDto(
  CreateRoundQuestionBodySchema
) {}

export const CreateRoundQuestionResSchema = resSchema(RoundQuestionSchema)

// Response DTOs

export type CreateRoundQuestionRes = z.infer<typeof CreateRoundQuestionResSchema>

export class CreateRoundQuestionResDTO extends createZodDto(
  CreateRoundQuestionResSchema
) {}

// Update Schema

export const UpdateRoundQuestionBodySchema =
  CreateRoundQuestionBodySchema.partial().strict()

export type UpdateRoundQuestionBody = z.infer<typeof UpdateRoundQuestionBodySchema>

export class UpdateRoundQuestionBodyDTO extends createZodDto(
  UpdateRoundQuestionBodySchema
) {}

export const UpdateRoundQuestionResSchema = CreateRoundQuestionResSchema

export type UpdateRoundQuestionRes = z.infer<typeof UpdateRoundQuestionResSchema>

export class UpdateRoundQuestionResDTO extends createZodDto(
  UpdateRoundQuestionResSchema
) {}

export const AnswerQuestionBodySchema = z
  .object({
    answerId: z.number(),
    timeAnswerMs: z.number()
  })
  .strict()

export type AnswerQuestionBody = z.infer<typeof AnswerQuestionBodySchema>

export class AnswerQuestionBodyDTO extends createZodDto(AnswerQuestionBodySchema) {}

// Query Schema

export const GetRoundQuestionParamsSchema = z.object({
  roundQuestionId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetRoundQuestionParams = z.infer<typeof GetRoundQuestionParamsSchema>

export class GetRoundQuestionParamsDTO extends createZodDto(
  GetRoundQuestionParamsSchema
) {}

export const GetRoundQuestionDetailResSchema = resSchema(GetRoundQuestionDetailSchema)

export type GetRoundQuestionDetailRes = z.infer<typeof GetRoundQuestionDetailResSchema>

export class GetRoundQuestionDetailResDTO extends createZodDto(
  GetRoundQuestionDetailResSchema
) {}

// ---- responses (output only)

// Answer: the question as read before the answer was saved, with its
// question bank and every answer row, its debuff (a whole row, kept as is)
// and whether it was answered before (one log id at most)
export const AnswerRoundQuestionResSchema = resSchema(
  z.object({
    id: z.number(),
    matchRoundParticipantId: z.number(),
    questionBankId: z.number(),
    debuffId: z.number().nullable(),
    timeLimitMs: z.number(),
    endTimeQuestion: z.date().nullable(),
    basePoints: z.number(),
    orderNumber: z.number(),
    createdAt: z.date(),
    updatedAt: z.date(),
    deletedAt: z.date().nullable(),
    questionBank: z.object({
      id: z.number(),
      questionJp: z.string().nullable(),
      questionType: z.string(),
      audioUrl: z.string().nullable(),
      questionKey: z.string().nullable(),
      role: z.string().nullable(),
      pronunciation: z.string().nullable(),
      levelN: z.number().nullable(),
      createdById: z.number().nullable(),
      createdAt: z.date(),
      updatedAt: z.date(),
      answers: z.array(
        z.object({
          id: z.number(),
          answerJp: z.string().nullable(),
          answerKey: z.string().nullable(),
          isCorrect: z.boolean(),
          questionBankId: z.number(),
          createdAt: z.date(),
          updatedAt: z.date()
        })
      )
    }),
    debuff: z.object({ id: z.number() }).passthrough().nullable(),
    matchRoundParticipant: z.object({
      matchParticipant: z.object({ userId: z.number() })
    }),
    roundQuestionsAnswerLogs: z.array(z.object({ id: z.number() }))
  })
)

export type AnswerRoundQuestionRes = z.infer<typeof AnswerRoundQuestionResSchema>

export class AnswerRoundQuestionResDTO extends createZodDto(
  AnswerRoundQuestionResSchema
) {}
