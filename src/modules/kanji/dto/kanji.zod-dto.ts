import { isKanjiCharacter } from '@/common/utils/japanese-text'
import { KanjiReadingSchema } from '@/modules/kanji-reading/entities/kanji-reading.entity'
import { createZodDto } from 'nestjs-zod'
import { KanjiSortField, SortOrder } from '@/common/enum/enum'
import { checkIdSchema } from '@/common/utils/id.validation'
import { KanjiMessage } from '@/i18n/message-keys'
import { paginatedResSchema } from '@/shared/utils/pagination'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import { KanjiManagementSchema, KanjiSchema } from '../entities/kanji.entity'

export const CreateKanjiSchema = z.object({
  character: z
    .string()
    .min(1, 'Ký tự Kanji không được để trống')
    .max(10, 'Ký tự Kanji quá dài (tối đa 10 ký tự)'),
  meaningKey: z
    .string()
    .min(1, 'Key nghĩa không được để trống')
    .max(200, 'Key nghĩa quá dài (tối đa 200 ký tự)'),
  strokeCount: z
    .number()
    .min(1, 'Số nét vẽ phải lớn hơn 0')
    .max(50, 'Số nét vẽ quá lớn (tối đa 50 nét)')
    .optional(),
  jlptLevel: z
    .number()
    .min(1, 'Cấp độ JLPT phải từ 1-5')
    .max(5, 'Cấp độ JLPT phải từ 1-5')
    .optional(),
  img: z.string().max(500, 'URL hình ảnh quá dài (tối đa 500 ký tự)').optional()
})

export type CreateKanjiBody = z.infer<typeof CreateKanjiSchema>

export class CreateKanjiBodyDTO extends createZodDto(CreateKanjiSchema) {}

export const UpdateKanjiSchema = z.object({
  character: z
    .string()
    .min(1, 'Ký tự Kanji không được để trống')
    .max(10, 'Ký tự Kanji quá dài (tối đa 10 ký tự)')
    .optional(),
  meaningKey: z
    .string()
    .min(1, 'Key nghĩa không được để trống')
    .max(200, 'Key nghĩa quá dài (tối đa 200 ký tự)')
    .optional(),
  strokeCount: z
    .number()
    .min(1, 'Số nét vẽ phải lớn hơn 0')
    .max(50, 'Số nét vẽ quá lớn (tối đa 50 nét)')
    .optional(),
  jlptLevel: z
    .number()
    .min(1, 'Cấp độ JLPT phải từ 1-5')
    .max(5, 'Cấp độ JLPT phải từ 1-5')
    .optional(),
  img: z.string().max(500, 'URL hình ảnh quá dài (tối đa 500 ký tự)').optional()
})

export type UpdateKanjiBody = z.infer<typeof UpdateKanjiSchema>

export class UpdateKanjiBodyDTO extends createZodDto(UpdateKanjiSchema) {}

// Get Kanji by ID params schema

export const GetKanjiByIdParamsSchema = z.object({
  id: checkIdSchema(KanjiMessage.INVALID_ID)
})

export type GetKanjiByIdParams = z.infer<typeof GetKanjiByIdParamsSchema>

export class GetKanjiByIdParamsDTO extends createZodDto(GetKanjiByIdParamsSchema) {}

// Get Kanji list query schema (standardize on currentPage/pageSize + sortOrder)

export const GetKanjiListQuerySchema = z.object({
  currentPage: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional()
    .default('1'),
  pageSize: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional()
    .default('10'),
  sortBy: z.nativeEnum(KanjiSortField).optional(),
  sortOrder: z.nativeEnum(SortOrder).optional(),
  search: z.string().optional(),
  jlptLevel: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional(),
  strokeCount: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional(),
  lessonId: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional()
})

export type GetKanjiListQuery = z.infer<typeof GetKanjiListQuerySchema>

export class GetKanjiListQueryDTO extends createZodDto(GetKanjiListQuerySchema) {}

// List Response Schema (internal use)

export const KanjiListResponseSchema = z.object({
  data: z.array(KanjiSchema),
  total: z.number(),
  currentPage: z.number(),
  pageSize: z.number(),
  totalPages: z.number()
})

export type KanjiListResponse = z.infer<typeof KanjiListResponseSchema>

export class KanjiListResponseDTO extends createZodDto(KanjiListResponseSchema) {}

// Standard Response Schemas (like vocabulary pattern)

export const KanjiResSchema = resSchema(KanjiSchema).strict()

export type KanjiRes = z.infer<typeof KanjiResSchema>

export class KanjiResDTO extends createZodDto(KanjiResSchema) {}

export const KanjiListResSchema = paginatedResSchema(KanjiSchema).strict()

export type KanjiListRes = z.infer<typeof KanjiListResSchema>

export class KanjiListResDTO extends createZodDto(KanjiListResSchema) {}

export const KanjiManagementListResSchema =
  paginatedResSchema(KanjiManagementSchema).strict()

export type KanjiManagementListRes = z.infer<typeof KanjiManagementListResSchema>

export class KanjiManagementListResDTO extends createZodDto(
  KanjiManagementListResSchema
) {}

// GET /kanji/stats has no success message today: message is optional
export const KanjiStatsResSchema = resSchema(
  z.object({
    totalKanji: z.number(),
    byJlptLevel: z.array(
      z.object({ jlptLevel: z.number().nullable(), count: z.number() })
    )
  })
).partial({ message: true })

export type KanjiStatsRes = z.infer<typeof KanjiStatsResSchema>

export class KanjiStatsResDTO extends createZodDto(KanjiStatsResSchema) {}

export type KanjiResponse = z.infer<typeof KanjiSchema>

export class KanjiResponseDTO extends createZodDto(KanjiSchema) {}

// Custom validation functions

const isOnyomiKunyomi = (text: string): boolean => {
  const onyomiKunyomiRegex = /^[\u3040-\u309F\u30A0-\u30FF\s\-\.\,\!\?\'\"]+$/
  return onyomiKunyomiRegex.test(text)
}

const isValidReadingType = (readingType: string): boolean => {
  const validTypes = ['onyomi', 'kunyomi', 'nanori', 'irregular']
  return validTypes.includes(readingType.toLowerCase())
}

// Reading schema for kanji with readings
const ReadingSchema = z.object({
  readingType: z
    .string()
    .min(1, KanjiMessage.READING_TYPE_INVALID)
    .max(20, KanjiMessage.READING_TYPE_INVALID)
    .refine(isValidReadingType, KanjiMessage.READING_TYPE_INVALID),
  reading: z
    .string()
    .min(1, KanjiMessage.READING_INVALID)
    .max(100, KanjiMessage.READING_INVALID)
    .refine(isOnyomiKunyomi, KanjiMessage.READING_INVALID)
})

// Meaning schema for kanji with meanings
const MeaningSchema = z.object({
  translations: z
    .record(z.enum(['vi', 'en']), z.string())
    .optional()
    .describe(
      'Translations cho nghĩa này theo ngôn ngữ. Chỉ hỗ trợ: vi (Việt), en (Anh). Ví dụ: { "vi": "nghĩa tiếng Việt", "en": "English meaning" }'
    )
})

// Main schema for creating kanji with readings and meanings
export const CreateKanjiWithMeaningsSchema = z.object({
  // Exactly one kanji (was checked in the service, with a regex that also
  // accepted Latin-extended letters)
  character: z
    .string({ required_error: KanjiMessage.CHARACTER_REQUIRED })
    .min(1, KanjiMessage.CHARACTER_REQUIRED)
    .refine(isKanjiCharacter, KanjiMessage.CHARACTER_INVALID),
  strokeCount: z
    .union([z.number(), z.string()])
    .transform((val) => (typeof val === 'string' ? parseInt(val) : val))
    .refine((val) => val >= 1 && val <= 50, KanjiMessage.STROKE_COUNT_INVALID)
    .optional(),
  jlptLevel: z
    .union([z.number(), z.string()])
    .transform((val) => {
      if (typeof val === 'string') {
        return parseInt(val)
      }
      return val
    })
    .refine((val) => val >= 1 && val <= 5, KanjiMessage.JLPT_LEVEL_INVALID)
    .optional(),
  img: z
    .string()
    .max(500, KanjiMessage.IMG_INVALID)
    .url(KanjiMessage.IMG_INVALID)
    .optional(),
  readings: z
    .union([z.array(ReadingSchema), z.string()])
    .transform((val) => {
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val)
          return Array.isArray(parsed) ? parsed : [parsed]
        } catch {
          // Nếu không phải JSON hợp lệ, coi như không hợp lệ để Zod báo lỗi
          return val
        }
      }
      return val
    })
    .pipe(
      z
        .array(ReadingSchema)
        .min(1, KanjiMessage.READINGS_COUNT)
        .max(10, KanjiMessage.READINGS_COUNT)
    )
    .optional(),
  meanings: z
    .union([MeaningSchema, z.array(MeaningSchema), z.string()])
    .transform((val) => {
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val)
          return parsed
        } catch {
          return val
        }
      }
      return val
    })
    .pipe(z.union([MeaningSchema, z.array(MeaningSchema)]))
    .optional()
    .describe(
      'Meaning object hoặc array of meanings. Chỉ lấy meaning đầu tiên để tạo meaningKey chính.'
    )
})

export type CreateKanjiWithMeaningsBody = z.infer<typeof CreateKanjiWithMeaningsSchema>

export class CreateKanjiWithMeaningsBodyDTO extends createZodDto(
  CreateKanjiWithMeaningsSchema
) {}

// Response schema
export const KanjiWithMeaningsResponseSchema = z.object({
  kanji: z.object({
    id: z.number(),
    character: z.string(),
    meaningKey: z.string(),
    strokeCount: z.number().nullable(),
    jlptLevel: z.number().nullable(),
    img: z.string().nullable().optional(),
    createdAt: z.date(),
    updatedAt: z.date()
  }),
  readings: z
    .array(
      z.object({
        id: z.number(),
        kanjiId: z.number(),
        readingType: z.string(),
        reading: z.string(),
        createdAt: z.date(),
        updatedAt: z.date()
      })
    )
    .optional(),
  meanings: z.array(
    z.object({
      meaningKey: z.string(),
      translations: z.record(z.string(), z.string()).optional()
    })
  )
})

// Standard response schema
export const KanjiWithMeaningsResSchema = resSchema(
  KanjiWithMeaningsResponseSchema
).strict()

export type KanjiWithMeaningsRes = z.infer<typeof KanjiWithMeaningsResSchema>

export class KanjiWithMeaningsResDTO extends createZodDto(KanjiWithMeaningsResSchema) {}

export const MeaningForKanjiUpdateSchema = z.object({
  id: z.number().optional(), // Nếu có id thì update, không có thì tạo mới
  meaningKey: z.string().min(1).max(500).optional(), // Optional - sẽ tự động generate nếu không có
  translations: z.record(z.string(), z.string()).optional() // { "vi": "nghĩa", "en": "meaning" }
})

export const UpdateKanjiWithMeaningsSchema = z.object({
  // meaningKey removed - tự động generate từ ID
  strokeCount: z.number().min(1).max(50).optional(),
  jlptLevel: z.number().min(1).max(5).optional(),
  readings: z
    .array(
      z.object({
        id: z.number().optional(), // Nếu có id thì update, không có thì tạo mới
        readingType: z.string().min(1).max(20),
        reading: z.string().min(1).max(100)
      })
    )
    .optional(),
  meanings: z.array(MeaningForKanjiUpdateSchema).optional()
})

export type UpdateKanjiWithMeaningsBody = z.infer<typeof UpdateKanjiWithMeaningsSchema>

export class UpdateKanjiWithMeaningsBodyDTO extends createZodDto(
  UpdateKanjiWithMeaningsSchema
) {}

export const UpdateKanjiWithMeaningsResponseSchema = z.object({
  kanji: KanjiSchema.optional(),
  readings: z.array(KanjiReadingSchema).optional(),
  meanings: z
    .array(
      z.object({
        id: z.number().optional(),
        meaningKey: z.string(),
        translations: z.record(z.string(), z.string()).optional()
      })
    )
    .optional()
})

export const UpdateKanjiWithMeaningsResSchema = resSchema(
  UpdateKanjiWithMeaningsResponseSchema
).strict()

export type UpdateKanjiWithMeaningsRes = z.infer<typeof UpdateKanjiWithMeaningsResSchema>

export class UpdateKanjiWithMeaningsResDTO extends createZodDto(
  UpdateKanjiWithMeaningsResSchema
) {}
