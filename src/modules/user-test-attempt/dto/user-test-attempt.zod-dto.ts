import { checkIdSchema } from '@/common/utils/id.validation'
import { UserTestAttemptMessage as M } from '@/i18n/message-keys'
import { RewardGrantResultSchema } from '@/modules/reward/dto/reward.zod-dto'
import { paginatedResSchema } from '@/shared/utils/pagination'
import { resSchema } from '@/shared/utils/res-schema'
import { TestAttemptStatus as PrismaTestAttemptStatus } from '@prisma/client'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'
import { UserTestAttemptSchema } from '../entities/user-test-attempt.entity'

export const statusOf = z.nativeEnum(PrismaTestAttemptStatus, {
  errorMap: () => ({ message: M.INVALID_STATUS })
})

export const CreateUserTestAttemptBodySchema = z.object({}).strict()

export type CreateUserTestAttemptBody = z.infer<typeof CreateUserTestAttemptBodySchema>

export class CreateUserTestAttemptBodyDTO extends createZodDto(
  CreateUserTestAttemptBodySchema
) {}

export const UpdateUserTestAttemptBodySchema = z
  .object({ status: statusOf.optional() })
  .strict()

export type UpdateUserTestAttemptBody = z.infer<typeof UpdateUserTestAttemptBodySchema>

export class UpdateUserTestAttemptBodyDTO extends createZodDto(
  UpdateUserTestAttemptBodySchema
) {}

export const UserTestAttemptResSchema = resSchema(UserTestAttemptSchema).strict()

export type UserTestAttemptRes = z.infer<typeof UserTestAttemptResSchema>

export class UserTestAttemptResDTO extends createZodDto(UserTestAttemptResSchema) {}

export const UserTestAttemptListResSchema =
  paginatedResSchema(UserTestAttemptSchema).strict()

export type UserTestAttemptListRes = z.infer<typeof UserTestAttemptListResSchema>

export class UserTestAttemptListResDTO extends createZodDto(
  UserTestAttemptListResSchema
) {}

export const GetUserTestAttemptByIdParamsSchema = z
  .object({ id: checkIdSchema(M.INVALID_ID) })
  .strict()

export type GetUserTestAttemptByIdParams = z.infer<
  typeof GetUserTestAttemptByIdParamsSchema
>

export class GetUserTestAttemptByIdParamsDTO extends createZodDto(
  GetUserTestAttemptByIdParamsSchema
) {}

export const CreateUserTestAttemptParamsSchema = z
  .object({ testId: checkIdSchema(M.INVALID_TEST_ID) })
  .strict()

export type CreateUserTestAttemptParams = z.infer<
  typeof CreateUserTestAttemptParamsSchema
>

export class CreateUserTestAttemptParamsDTO extends createZodDto(
  CreateUserTestAttemptParamsSchema
) {}

// GET /test/:id takes a test id

export const UserTestAttemptTestParamsSchema = z
  .object({ id: checkIdSchema(M.INVALID_TEST_ID) })
  .strict()

export type UserTestAttemptTestParams = z.infer<typeof UserTestAttemptTestParamsSchema>

export class UserTestAttemptTestParamsDTO extends createZodDto(
  UserTestAttemptTestParamsSchema
) {}

export const GetUserTestAttemptListQuerySchema = z
  .object({
    currentPage: checkIdSchema(M.INVALID_PAGE).default(1),
    pageSize: checkIdSchema(M.INVALID_PAGE_SIZE).default(10),
    userId: checkIdSchema(M.INVALID_USER_ID).optional(),
    testId: checkIdSchema(M.INVALID_TEST_ID).optional(),
    status: statusOf.optional()
  })
  .strict()

export type GetUserTestAttemptListQuery = z.infer<
  typeof GetUserTestAttemptListQuerySchema
>

export class GetUserTestAttemptListQueryDTO extends createZodDto(
  GetUserTestAttemptListQuerySchema
) {}

// Submit / abandon body: time spent in seconds, optional. The app sends no
// body to abandon, so a missing body is {}

export const CheckTestCompletionBodySchema = z
  .object({
    time: z
      .number({ invalid_type_error: M.INVALID_TIME })
      .int(M.INVALID_TIME)
      .nonnegative(M.INVALID_TIME)
      .optional()
  })
  .strict()
  .default({})

export type CheckTestCompletionBody = z.infer<typeof CheckTestCompletionBodySchema>

export class CheckTestCompletionBodyDTO extends createZodDto(
  CheckTestCompletionBodySchema
) {}

// Grading responses. status is the attempt's status after the step (check
// previews COMPLETED/FAILED without saving it)
const GradingStatusSchema = z.enum(['IN_PROGRESS', 'COMPLETED', 'FAILED'])

export const TestCheckCompletionSchema = z.object({
  isCompleted: z.boolean(),
  totalQuestions: z.number(),
  answeredQuestions: z.number(),
  unansweredQuestions: z.number(),
  unansweredQuestionIds: z.array(z.number()).optional(),
  allCorrect: z.boolean(),
  status: GradingStatusSchema
})

export type TestCheckCompletion = z.infer<typeof TestCheckCompletionSchema>

export const TestCheckCompletionResSchema = resSchema(TestCheckCompletionSchema)

export type TestCheckCompletionRes = z.infer<typeof TestCheckCompletionResSchema>

export class TestCheckCompletionResDTO extends createZodDto(
  TestCheckCompletionResSchema
) {}

// score is missing when nothing was answered; rewards only on a lesson review
// (null when it failed or the lesson has none)
export const TestSubmitCompletionSchema = TestCheckCompletionSchema.extend({
  score: z.number().optional(),
  rewards: RewardGrantResultSchema.nullable().optional()
})

export type TestSubmitCompletion = z.infer<typeof TestSubmitCompletionSchema>

export const TestSubmitCompletionResSchema = resSchema(TestSubmitCompletionSchema)

export type TestSubmitCompletionRes = z.infer<typeof TestSubmitCompletionResSchema>

export class TestSubmitCompletionResDTO extends createZodDto(
  TestSubmitCompletionResSchema
) {}

// levelId is always null: the app saves the level itself (PUT /user/levelJLPT)
export const PlacementResultSchema = z.object({
  levelN: z.number(),
  levelId: z.null(),
  totalCorrect: z.number(),
  totalQuestions: z.number(),
  percentage: z.number()
})

export type PlacementResult = z.infer<typeof PlacementResultSchema>

export const PlacementResultResSchema = resSchema(PlacementResultSchema)

export type PlacementResultRes = z.infer<typeof PlacementResultResSchema>

export class PlacementResultResDTO extends createZodDto(PlacementResultResSchema) {}

// A test set as the questions and review screens show it. The lesson review
// groups answer logs by question type, so its sets and links have no id
const TestSetViewSchema = <T extends z.ZodTypeAny>(questionBank: T) =>
  z.object({
    id: z.number().nullable(),
    name: z.string().nullable(),
    description: z.string().nullable().optional(),
    content: z.string().nullable().optional(),
    audioUrl: z.string().nullable().optional(),
    testType: z.string(),
    testSetQuestionBanks: z.array(
      z.object({
        id: z.number().nullable(),
        questionOrder: z.number(),
        questionBank
      })
    )
  })

export const TestQuestionsSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  testType: z.string(),
  testSets: z.array(
    TestSetViewSchema(
      z.object({
        id: z.number(),
        question: z.string(),
        questionType: z.string(),
        audioUrl: z.string().nullable(),
        pronunciation: z.string().nullable(),
        answers: z.array(z.object({ id: z.number(), answer: z.string() })),
        selectedAnswerId: z.number().optional()
      })
    )
  ),
  userTestAttemptId: z.number(),
  totalQuestions: z.number(),
  answeredQuestions: z.number(),
  time: z.number()
})

export type TestQuestions = z.infer<typeof TestQuestionsSchema>

export const TestQuestionsResSchema = resSchema(TestQuestionsSchema)

export type TestQuestionsRes = z.infer<typeof TestQuestionsResSchema>

export class TestQuestionsResDTO extends createZodDto(TestQuestionsResSchema) {}

// The right answer and a wrong pick carry a type and an explanation (the
// app reads the misspelt explantion)
export const TestReviewAnswerSchema = z.object({
  id: z.number(),
  answer: z.string(),
  type: z.enum(['correct_answer', 'user_selected_incorrect']).optional(),
  explantion: z.string().optional()
})

export type TestReviewAnswer = z.infer<typeof TestReviewAnswerSchema>

export const TestReviewQuestionSchema = z.object({
  id: z.number(),
  question: z.string(),
  isCorrect: z.boolean(),
  answers: z.array(TestReviewAnswerSchema)
})

export type TestReviewQuestion = z.infer<typeof TestReviewQuestionSchema>

export const TestReviewSetSchema = TestSetViewSchema(TestReviewQuestionSchema)

export type TestReviewSet = z.infer<typeof TestReviewSetSchema>

export const TestReviewSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  testType: z.string(),
  testSets: z.array(TestReviewSetSchema),
  totalQuestions: z.number(),
  answeredCorrect: z.number(),
  answeredInCorrect: z.number(),
  score: z.number(),
  time: z.number(),
  status: statusOf
})

export type TestReview = z.infer<typeof TestReviewSchema>

// An attempt not graded yet gives only its status
export const TestReviewResSchema = resSchema(
  z.union([TestReviewSchema, z.object({ status: statusOf })])
)

export type TestReviewRes = z.infer<typeof TestReviewResSchema>

export class TestReviewResDTO extends createZodDto(TestReviewResSchema) {}
