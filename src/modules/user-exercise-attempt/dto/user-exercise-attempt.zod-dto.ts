import { checkIdSchema } from '@/common/utils/id.validation'
import { UserExerciseAttemptMessage as M } from '@/i18n/message-keys'
import { paginatedResSchema } from '@/shared/utils/pagination'
import { RewardGrantResultSchema } from '@/modules/reward/dto/reward.zod-dto'
import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'
import {
  ExerciseAttemptStatusSchema,
  LatestExerciseAttemptSchema,
  UserExerciseAttemptSchema
} from '../entities/user-exercise-attempt.entity'

export const CreateUserExerciseAttemptBodySchema = z.object({}).strict()

export type CreateUserExerciseAttemptBody = z.infer<
  typeof CreateUserExerciseAttemptBodySchema
>

export class CreateUserExerciseAttemptBodyDTO extends createZodDto(
  CreateUserExerciseAttemptBodySchema
) {}

// The app continues (IN_PROGRESS) or skips an attempt. COMPLETED/FAILED come
// only from submit-completion, which grades the answers

export const UpdateUserExerciseAttemptBodySchema = z
  .object({
    status: z
      .enum(['IN_PROGRESS', 'SKIPPED', 'ABANDONED'], {
        errorMap: () => ({ message: M.INVALID_STATUS })
      })
      .optional()
  })
  .strict()

export type UpdateUserExerciseAttemptBody = z.infer<
  typeof UpdateUserExerciseAttemptBodySchema
>

export class UpdateUserExerciseAttemptBodyDTO extends createZodDto(
  UpdateUserExerciseAttemptBodySchema
) {}

export const UserExerciseAttemptResSchema = resSchema(UserExerciseAttemptSchema).strict()

export type UserExerciseAttemptRes = z.infer<typeof UserExerciseAttemptResSchema>

export class UserExerciseAttemptResDTO extends createZodDto(
  UserExerciseAttemptResSchema
) {}

export const UserExerciseAttemptListResSchema = paginatedResSchema(
  UserExerciseAttemptSchema
).strict()

export type UserExerciseAttemptListRes = z.infer<typeof UserExerciseAttemptListResSchema>

export class UserExerciseAttemptListResDTO extends createZodDto(
  UserExerciseAttemptListResSchema
) {}

export const GetUserExerciseAttemptByIdParamsSchema = z
  .object({ id: checkIdSchema(M.INVALID_ID) })
  .strict()

export type GetUserExerciseAttemptByIdParams = z.infer<
  typeof GetUserExerciseAttemptByIdParamsSchema
>

export class GetUserExerciseAttemptByIdParamsDTO extends createZodDto(
  GetUserExerciseAttemptByIdParamsSchema
) {}

export const CreateUserExerciseAttemptParamsSchema = z
  .object({ exerciseId: checkIdSchema(M.INVALID_EXERCISE_ID) })
  .strict()

export type CreateUserExerciseAttemptParams = z.infer<
  typeof CreateUserExerciseAttemptParamsSchema
>

export class CreateUserExerciseAttemptParamsDTO extends createZodDto(
  CreateUserExerciseAttemptParamsSchema
) {}

export const UserExerciseAttemptLessonParamsSchema = z
  .object({ lessonId: checkIdSchema(M.INVALID_LESSON_ID) })
  .strict()

export type UserExerciseAttemptLessonParams = z.infer<
  typeof UserExerciseAttemptLessonParamsSchema
>

export class UserExerciseAttemptLessonParamsDTO extends createZodDto(
  UserExerciseAttemptLessonParamsSchema
) {}

export const GetUserExerciseAttemptListQuerySchema = z
  .object({
    currentPage: checkIdSchema(M.INVALID_PAGE).default(1),
    pageSize: checkIdSchema(M.INVALID_PAGE_SIZE).default(10),
    userId: checkIdSchema(M.INVALID_USER_ID).optional(),
    exerciseId: checkIdSchema(M.INVALID_EXERCISE_ID).optional(),
    status: z
      .enum(ExerciseAttemptStatusSchema.options, {
        errorMap: () => ({ message: M.INVALID_STATUS })
      })
      .optional()
  })
  .strict()

export type GetUserExerciseAttemptListQuery = z.infer<
  typeof GetUserExerciseAttemptListQuerySchema
>

export class GetUserExerciseAttemptListQueryDTO extends createZodDto(
  GetUserExerciseAttemptListQuerySchema
) {}

export const LatestExerciseAttemptsByLessonResSchema = resSchema(
  z.array(LatestExerciseAttemptSchema)
).strict()

export type LatestExerciseAttemptsByLessonRes = z.infer<
  typeof LatestExerciseAttemptsByLessonResSchema
>

export class LatestExerciseAttemptsByLessonResDTO extends createZodDto(
  LatestExerciseAttemptsByLessonResSchema
) {}

// Submit / abandon body: time spent in seconds, optional

export const CheckExerciseCompletionBodySchema = z
  .object({
    time: z
      .number({ invalid_type_error: M.INVALID_TIME })
      .int(M.INVALID_TIME)
      .nonnegative(M.INVALID_TIME)
      .optional()
  })
  .strict()

export type CheckExerciseCompletionBody = z.infer<
  typeof CheckExerciseCompletionBodySchema
>

export class CheckExerciseCompletionBodyDTO extends createZodDto(
  CheckExerciseCompletionBodySchema
) {}

// === Grading (check, submit, questions, review) ===

const GradingStatusSchema = z.enum(['IN_PROGRESS', 'COMPLETED', 'FAILED'])

// GET :id/check-completion — unansweredQuestionIds only while some are left
export const ExerciseCheckCompletionSchema = z.object({
  isCompleted: z.boolean(),
  totalQuestions: z.number(),
  answeredQuestions: z.number(),
  unansweredQuestions: z.number(),
  unansweredQuestionIds: z.array(z.number()).optional(),
  allCorrect: z.boolean(),
  status: GradingStatusSchema
})

export type ExerciseCheckCompletion = z.infer<typeof ExerciseCheckCompletionSchema>

export const ExerciseCheckCompletionResSchema = resSchema(ExerciseCheckCompletionSchema)

export type ExerciseCheckCompletionRes = z.infer<typeof ExerciseCheckCompletionResSchema>

export class ExerciseCheckCompletionResDTO extends createZodDto(
  ExerciseCheckCompletionResSchema
) {}

// PUT :id/submit-completion — rewards only when every answer is right
export const ExerciseSubmitCompletionSchema = ExerciseCheckCompletionSchema.extend({
  score: z.number(),
  rewards: RewardGrantResultSchema.nullable()
})

export type ExerciseSubmitCompletion = z.infer<typeof ExerciseSubmitCompletionSchema>

export const ExerciseSubmitCompletionResSchema = resSchema(ExerciseSubmitCompletionSchema)

export type ExerciseSubmitCompletionRes = z.infer<
  typeof ExerciseSubmitCompletionResSchema
>

export class ExerciseSubmitCompletionResDTO extends createZodDto(
  ExerciseSubmitCompletionResSchema
) {}

// GET exercise/:id — the questions in the user's language; `choose` marks the
// answers of an abandoned attempt being resumed
export const ExerciseQuestionsSchema = z.object({
  id: z.number(),
  exerciseType: z.string(),
  isBlocked: z.boolean(),
  testSetId: z.number().nullable(),
  testSet: z
    .object({
      id: z.number(),
      testSetQuestionBanks: z.array(
        z.object({
          id: z.number(),
          questionOrder: z.number(),
          questionBank: z.object({
            id: z.number(),
            question: z.string(),
            answers: z.array(
              z.object({
                id: z.number(),
                answer: z.string(),
                choose: z.literal('choose').optional()
              })
            )
          })
        })
      )
    })
    .nullable(),
  userExerciseAttemptId: z.number(),
  totalQuestions: z.number(),
  answeredQuestions: z.number(),
  time: z.number()
})

export type ExerciseQuestions = z.infer<typeof ExerciseQuestionsSchema>

export const ExerciseQuestionsResSchema = resSchema(ExerciseQuestionsSchema)

export type ExerciseQuestionsRes = z.infer<typeof ExerciseQuestionsResSchema>

export class ExerciseQuestionsResDTO extends createZodDto(ExerciseQuestionsResSchema) {}

// GET exercise/:id/review — the answers of a finished attempt (the app reads
// `explantion`, spelled so); only the status while it is not finished
const ExerciseReviewAnswerSchema = z.object({
  id: z.number(),
  answer: z.string(),
  type: z.enum(['correct_answer', 'user_selected_incorrect']).optional(),
  explantion: z.string().optional()
})

export const ExerciseReviewSchema = z.object({
  id: z.number(),
  exerciseType: z.string(),
  isBlocked: z.boolean(),
  testSetId: z.number().nullable(),
  testSet: z
    .object({
      id: z.number(),
      testSetQuestionBanks: z.array(
        z.object({
          id: z.number(),
          questionOrder: z.number(),
          questionBank: z.object({
            id: z.number(),
            question: z.string(),
            isCorrect: z.boolean(),
            answers: z.array(ExerciseReviewAnswerSchema)
          })
        })
      )
    })
    .nullable(),
  totalQuestions: z.number(),
  answeredCorrect: z.number(),
  answeredInCorrect: z.number(),
  score: z.number(),
  time: z.number(),
  status: ExerciseAttemptStatusSchema
})

export type ExerciseReview = z.infer<typeof ExerciseReviewSchema>

export const ExerciseReviewResSchema = resSchema(
  z.union([ExerciseReviewSchema, z.object({ status: ExerciseAttemptStatusSchema })])
)

export type ExerciseReviewRes = z.infer<typeof ExerciseReviewResSchema>

export class ExerciseReviewResDTO extends createZodDto(ExerciseReviewResSchema) {}
