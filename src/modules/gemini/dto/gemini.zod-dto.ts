import { GeminiMessage as M } from '@/i18n/message-keys'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

const errorMap = (message: string) => ({ errorMap: () => ({ message }) })

// multipart sends numbers as text
const limitField = (max: number, fallback: number) =>
  z.coerce
    .number(errorMap(M.LIMIT_INVALID))
    .int(M.LIMIT_INVALID)
    .min(1, M.LIMIT_INVALID)
    .max(max, M.LIMIT_INVALID)
    .optional()
    .default(fallback)

// POST /gemini/recommendations(/srs|/skills), multipart. useServiceAccount is
// still sent by the app; the key is chosen on the server
export const RecommendationsBodySchema = z
  .object({
    limit: limitField(50, 10),
    useServiceAccount: z.string().optional()
  })
  .strict()

export type RecommendationsBody = z.infer<typeof RecommendationsBodySchema>

export class RecommendationsBodyDTO extends createZodDto(RecommendationsBodySchema) {}

// Items the model returned, as the app lists them (model output: loose types)
export const RecommendationsResSchema = resSchema(
  z.object({
    title: z.string(),
    items: z.array(
      z.object({
        contentType: z.string().nullable().optional(),
        contentId: z.coerce.number(),
        questionBankId: z.coerce.number().nullable().optional(),
        reason: z.string().nullable().optional(),
        priority: z.union([z.string(), z.number()]).nullable().optional()
      })
    )
  })
)

export type RecommendationsRes = z.infer<typeof RecommendationsResSchema>

export class RecommendationsResDTO extends createZodDto(RecommendationsResSchema) {}

export const RecommendationStatusSchema = z.enum(
  ['PENDING', 'DONE', 'DISMISSED'],
  errorMap(M.STATUS_INVALID)
)

// GET /gemini/recommendations/saved
export const ListSavedRecommendationsQuerySchema = z.object({
  status: RecommendationStatusSchema.optional(),
  limit: limitField(100, 50)
})

export type ListSavedRecommendationsQuery = z.infer<
  typeof ListSavedRecommendationsQuerySchema
>

export class ListSavedRecommendationsQueryDTO extends createZodDto(
  ListSavedRecommendationsQuerySchema
) {}

export const SavedRecommendationsResSchema = resSchema(
  z.object({
    title: z.string(),
    items: z.array(
      z.object({
        type: z.string(),
        id: z.number(),
        reason: z.string(),
        status: RecommendationStatusSchema,
        createdAt: z.date(),
        question: z
          .object({
            questionJp: z.string().nullable(),
            questionType: z.string().nullable(),
            levelN: z.number().nullable(),
            audioUrl: z.string().nullable()
          })
          .optional()
      })
    )
  })
)

export type SavedRecommendationsRes = z.infer<typeof SavedRecommendationsResSchema>

export class SavedRecommendationsResDTO extends createZodDto(
  SavedRecommendationsResSchema
) {}

export const RecommendationIdParamsSchema = z.object({
  id: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type RecommendationIdParams = z.infer<typeof RecommendationIdParamsSchema>

export class RecommendationIdParamsDTO extends createZodDto(
  RecommendationIdParamsSchema
) {}

// PUT /gemini/recommendations/:id/status
export const UpdateRecommendationStatusBodySchema = z
  .object({ status: z.enum(['DONE', 'DISMISSED'], errorMap(M.STATUS_INVALID)) })
  .strict()

export type UpdateRecommendationStatusBody = z.infer<
  typeof UpdateRecommendationStatusBodySchema
>

export class UpdateRecommendationStatusBodyDTO extends createZodDto(
  UpdateRecommendationStatusBodySchema
) {}

export const UpdateRecommendationStatusResSchema = resSchema(
  z.object({ id: z.number(), status: RecommendationStatusSchema })
)

export type UpdateRecommendationStatusRes = z.infer<
  typeof UpdateRecommendationStatusResSchema
>

export class UpdateRecommendationStatusResDTO extends createZodDto(
  UpdateRecommendationStatusResSchema
) {}
