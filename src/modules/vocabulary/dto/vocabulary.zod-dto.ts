import { MeaningSchema } from '@/modules/meaning/entities/meaning.entity'
import { VocabularySortField, VocabularySortOrder } from '@/common/enum/enum'
import { checkIdSchema } from '@/common/utils/id.validation'
import { VocabularyMessage } from '@/i18n/message-keys'
import { paginatedResSchema } from '@/shared/utils/pagination'
import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'
import {
  VocabularySchema,
  VocabularySearchItemSchema
} from '../entities/vocabulary.entity'

// Query numbers arrive as strings; the defaults are strings parsed the same way
const queryInt = z.string().transform((val) => parseInt(val, 10))

const pageQueryShape = (defaultPageSize: string) => ({
  currentPage: queryInt.optional().default('1'),
  pageSize: queryInt.optional().default(defaultPageSize)
})

export const CreateVocabularyBodySchema = VocabularySchema.pick({
  wordJp: true,
  reading: true,
  imageUrl: true,
  audioUrl: true
}).strict()

export type CreateVocabularyBody = z.infer<typeof CreateVocabularyBodySchema>

export class CreateVocabularyBodyDTO extends createZodDto(CreateVocabularyBodySchema) {}

export const UpdateVocabularyBodySchema = VocabularySchema.pick({
  wordJp: true,
  reading: true,
  imageUrl: true,
  audioUrl: true
})
  .partial()
  .strict()

export type UpdateVocabularyBody = z.infer<typeof UpdateVocabularyBodySchema>

export class UpdateVocabularyBodyDTO extends createZodDto(UpdateVocabularyBodySchema) {}

export const VocabularyResSchema = resSchema(VocabularySchema).strict()

export type VocabularyRes = z.infer<typeof VocabularyResSchema>

export class VocabularyResDTO extends createZodDto(VocabularyResSchema) {}

export const VocabularyListResSchema = paginatedResSchema(VocabularySchema).strict()

export type VocabularyListRes = z.infer<typeof VocabularyListResSchema>

export class VocabularyListResDTO extends createZodDto(VocabularyListResSchema) {}

export const GetVocabularyByIdParamsSchema = z
  .object({
    id: checkIdSchema(VocabularyMessage.INVALID_ID)
  })
  .strict()

export type GetVocabularyByIdParams = z.infer<typeof GetVocabularyByIdParamsSchema>

export class GetVocabularyByIdParamsDTO extends createZodDto(
  GetVocabularyByIdParamsSchema
) {}

export const GetVocabularyListQuerySchema = z
  .object({
    ...pageQueryShape('10'),
    search: z.string().optional(),
    levelN: queryInt.optional(),
    lessonId: queryInt.optional(),
    sortBy: z
      .nativeEnum(VocabularySortField)
      .optional()
      .default(VocabularySortField.CREATED_AT),
    sort: z.nativeEnum(VocabularySortOrder).optional().default(VocabularySortOrder.DESC)
  })
  .strict()

export type GetVocabularyListQuery = z.infer<typeof GetVocabularyListQuerySchema>

export class GetVocabularyListQueryDTO extends createZodDto(
  GetVocabularyListQuerySchema
) {}

// Statistics Schema
export const VocabularyStatisticsSchema = z.object({
  totalVocabulary: z.number(),
  totalKanji: z.number(),
  vocabularyN5: z.number(),
  vocabularyN4: z.number(),
  vocabularyN3: z.number(),
  vocabularyN2: z.number(),
  vocabularyN1: z.number()
})

export const VocabularyStatisticsResSchema = resSchema(
  VocabularyStatisticsSchema
).strict()

export type VocabularyStatisticsRes = z.infer<typeof VocabularyStatisticsResSchema>

export class VocabularyStatisticsResDTO extends createZodDto(
  VocabularyStatisticsResSchema
) {}

export const VocabularySearchQuerySchema = z
  .object({
    keyword: z.string().min(1, 'Từ khóa tìm kiếm không được để trống'),
    ...pageQueryShape('20')
  })
  .strict()

export type VocabularySearchQuery = z.infer<typeof VocabularySearchQuerySchema>

export class VocabularySearchQueryDTO extends createZodDto(VocabularySearchQuerySchema) {}

export const VocabularySearchResSchema = paginatedResSchema(
  VocabularySearchItemSchema
).strict()

export type VocabularySearchRes = z.infer<typeof VocabularySearchResSchema>

export class VocabularySearchResDTO extends createZodDto(VocabularySearchResSchema) {}

// Detail Schema (for search/:id)
export const VocabularyMeaningDetailSchema = z.object({
  id: z.number(),
  meaning: z.string(),
  exampleSentenceJp: z.string().nullable(),
  exampleSentence: z.string().nullable(),
  wordType: z.any().nullable().optional()
})

export const VocabularyDetailSchema = z.object({
  id: z.number(),
  wordJp: z.string(),
  reading: z.string(),
  audioUrl: z.string().nullable(),
  imageUrl: z.string().nullable(),
  levelN: z.number().nullable(),
  wordType: z.string().nullable(),
  kanjiMeaning: z.string(),
  meanings: z.array(VocabularyMeaningDetailSchema),
  relatedWords: z.array(VocabularySearchItemSchema)
})

export const VocabularyDetailResSchema = resSchema(VocabularyDetailSchema).strict()

export type VocabularyDetailRes = z.infer<typeof VocabularyDetailResSchema>

export class VocabularyDetailResDTO extends createZodDto(VocabularyDetailResSchema) {}

export const VocabularySearchHistoryQuerySchema = z.object(pageQueryShape('20')).strict()

export type VocabularySearchHistoryQuery = z.infer<
  typeof VocabularySearchHistoryQuerySchema
>

export class VocabularySearchHistoryQueryDTO extends createZodDto(
  VocabularySearchHistoryQuerySchema
) {}

// Search History Schema
export const VocabularySearchHistoryItemSchema = z.object({
  id: z.number(),
  searchKeyword: z.string(),
  createdAt: z.date()
})

export const VocabularySearchHistoryResSchema = paginatedResSchema(
  VocabularySearchHistoryItemSchema
).strict()

export type VocabularySearchHistoryRes = z.infer<typeof VocabularySearchHistoryResSchema>

export class VocabularySearchHistoryResDTO extends createZodDto(
  VocabularySearchHistoryResSchema
) {}

// ---- responses (output only)

export const VocabularyMeaningAddedResSchema = resSchema(MeaningSchema)

export type VocabularyMeaningAddedRes = z.infer<typeof VocabularyMeaningAddedResSchema>

export class VocabularyMeaningAddedResDTO extends createZodDto(
  VocabularyMeaningAddedResSchema
) {}

// Create full: the word (an existing one may carry more fields: kept), the
// meaning with the translations and examples as sent
export const VocabularyCreateFullResSchema = resSchema(
  z.object({
    vocabulary: z
      .object({
        id: z.number(),
        wordJp: z.string(),
        reading: z.string(),
        imageUrl: z.string().nullable(),
        audioUrl: z.string().nullable(),
        levelN: z.number().nullable(),
        wordTypeId: z.number().nullable(),
        createdById: z.number().nullable(),
        createdAt: z.date(),
        updatedAt: z.date()
      })
      .passthrough(),
    meaning: z.object({
      id: z.number(),
      translations: z.array(z.object({ language_code: z.string(), value: z.string() })),
      examples: z.array(
        z.object({
          original_sentence: z.string(),
          translations: z.array(
            z.object({ language_code: z.string(), sentence: z.string() })
          )
        })
      )
    }),
    translationsCreated: z.number(),
    isNew: z.boolean()
  })
)

export type VocabularyCreateFullRes = z.infer<typeof VocabularyCreateFullResSchema>

export class VocabularyCreateFullResDTO extends createZodDto(
  VocabularyCreateFullResSchema
) {}

// Schema để thêm nghĩa mới
export const AddMeaningToVocabularySchema = z.object({
  vocabularyId: z.number().min(1, 'Vocabulary ID phải lớn hơn 0'),
  wordTypeId: z.number().min(1, 'WordType ID phải lớn hơn 0').optional(),
  exampleSentenceJp: z
    .string()
    .max(1000, 'Câu ví dụ tiếng Nhật quá dài (tối đa 1000 ký tự)')
    .optional()
})

export type AddMeaningToVocabulary = z.infer<typeof AddMeaningToVocabularySchema>

export class AddMeaningToVocabularyDTO extends createZodDto(
  AddMeaningToVocabularySchema
) {}

// Schema cho translation item
const TranslationItemSchema = z.object({
  language_code: z.string().min(2, 'Mã ngôn ngữ phải có ít nhất 2 ký tự'),
  value: z.string().min(1, 'Nội dung dịch không được để trống')
})

// Schema cho example translation item (sentence trong một ngôn ngữ)
const ExampleTranslationItemSchema = z.object({
  language_code: z.string().min(2, 'Mã ngôn ngữ phải có ít nhất 2 ký tự'),
  sentence: z.string().min(1, 'Câu dịch không được để trống')
})

// Schema cho example (có original_sentence và translations)
const ExampleTranslationSchema = z.object({
  original_sentence: z.string().min(1, 'Câu gốc không được để trống'),
  translations: z.array(ExampleTranslationItemSchema).min(1, 'Phải có ít nhất 1 bản dịch')
})

// Schema cho translations object
const TranslationsSchema = z.object({
  meaning: z.array(TranslationItemSchema).min(1, 'Phải có ít nhất 1 nghĩa'),
  examples: z.array(ExampleTranslationSchema).optional()
})

export type Translations = z.infer<typeof TranslationsSchema>

// Schema for multipart/form-data (translations as string or object)
export const CreateVocabularyFullMultipartSchema = z.object({
  word_jp: z.string().min(1, 'Từ tiếng Nhật không được để trống'),
  reading: z.string().min(1, 'Cách đọc không được để trống'),
  level_n: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional(),
  word_type_id: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional(),
  translations: z.union([
    z.string().transform((val) => JSON.parse(val)), // JSON string → object
    TranslationsSchema // Object trực tiếp
  ])
})

export type CreateVocabularyFullMultipart = z.infer<
  typeof CreateVocabularyFullMultipartSchema
>

export class CreateVocabularyFullMultipartDTO extends createZodDto(
  CreateVocabularyFullMultipartSchema
) {}

// Zod schemas for response
const VocabularyDataResponseSchema = z.object({
  id: z.number(),
  wordJp: z.string(),
  reading: z.string(),
  levelN: z.number().optional(),
  wordTypeId: z.number().optional(),
  createdById: z.number().optional(),
  imageUrl: z.string().nullable().optional(),
  audioUrl: z.string().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
})

const MeaningDataResponseSchema = z.object({
  id: z.number(),
  translations: z.array(TranslationItemSchema),
  examples: z.array(ExampleTranslationSchema).optional()
})

const CreateVocabularyFullResponseSchema = z.object({
  data: z.object({
    vocabulary: VocabularyDataResponseSchema,
    meaning: MeaningDataResponseSchema,
    translationsCreated: z.number(),
    isNew: z.boolean()
  }),
  message: z.string()
})

export type CreateVocabularyFullResponse = z.infer<
  typeof CreateVocabularyFullResponseSchema
>

export class CreateVocabularyFullResponseDTO extends createZodDto(
  CreateVocabularyFullResponseSchema
) {}
