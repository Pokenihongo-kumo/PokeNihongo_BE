import { extendZodWithOpenApi } from '@anatine/zod-openapi'
import { patchNestJsSwagger } from 'nestjs-zod'
import { z } from 'zod'

extendZodWithOpenApi(z)
patchNestJsSwagger()

// Custom validation functions for Japanese text
const isJapaneseText = (text: string): boolean => {
  // Japanese text contains ONLY Hiragana, Katakana, Kanji, and some punctuation
  // Must contain at least one Japanese character and no non-Japanese characters

  // Check if contains any non-Japanese characters (Latin, numbers, special chars)
  const hasNonJapanese = /[a-zA-Z0-9@#$%^&*()_+=\[\]{}|\\:";'<>?,./`~]/.test(text)

  if (hasNonJapanese) {
    return false
  }

  // Must contain at least one Japanese character (Hiragana, Katakana, Kanji)
  const japaneseRegex =
    /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u3400-\u4DBF\u20000-\u2A6DF\u2A700-\u2B73F\u2B740-\u2B81F\u2B820-\u2CEAF\uF900-\uFAFF\u2F800-\u2FA1F]/
  const hasJapanese = japaneseRegex.test(text)

  return hasJapanese
}

// Custom error messages
const JAPANESE_TEXT_ERROR =
  'Phải là văn bản tiếng Nhật thuần túy (CHỈ chứa Hiragana, Katakana, hoặc Kanji - không cho phép số hoặc ký tự Latin)'

// WordType schema for nested relation
export const WordTypeSchema = z.object({
  id: z.number(),
  nameKey: z.string(),
  name: z.string().optional() // Resolved translation value
})

export const VocabularySchema = z.object({
  id: z.number(),
  wordJp: z
    .string()
    .min(1, 'Từ tiếng Nhật không được để trống')
    .max(500, 'Từ tiếng Nhật quá dài (tối đa 500 ký tự)')
    .refine(isJapaneseText, {
      message: JAPANESE_TEXT_ERROR
    }),
  reading: z
    .string()
    .min(1, 'Cách đọc không được để trống')
    .max(500, 'Cách đọc quá dài (tối đa 500 ký tự)'),
  imageUrl: z.string().url().nullable().optional(),
  audioUrl: z.string().url().nullable().optional(),
  levelN: z.number().min(1).max(5).nullable().optional(),
  wordType: WordTypeSchema.nullable().optional(),
  createdById: z.number().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export type Vocabulary = z.infer<typeof VocabularySchema>

// Search Schema
export const VocabularySearchItemSchema = z.object({
  id: z.number(),
  wordJp: z.string(),
  reading: z.string(),
  meaning: z.string()
})
