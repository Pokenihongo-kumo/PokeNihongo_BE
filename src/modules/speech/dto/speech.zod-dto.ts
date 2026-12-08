import { SpeechMessage as M } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'
import { SPEECH_CONFIG } from '../config/speech.config'

const errorMap = (message: string) => ({ errorMap: () => ({ message }) })
// multipart sends every field as text: 'true' / 'false'
const booleanField = z
  .union([z.boolean(), z.enum(['true', 'false'], errorMap(M.INVALID_BOOLEAN))])
  .transform((v) => v === true || v === 'true')

// POST /speech/to-text (multipart, the file is `audio`); defaults in SPEECH_CONFIG
export const SpeechToTextBodySchema = z.object({
  languageCode: z
    .string()
    .refine((v) => SPEECH_CONFIG.SUPPORTED_LANGUAGES.includes(v), M.INVALID_LANGUAGE)
    .optional(),
  // '16000' from multipart becomes 16000 (it used to fail the check: 500)
  sampleRateHertz: z.coerce
    .number({ invalid_type_error: M.INVALID_SAMPLE_RATE })
    .refine(
      (v) => SPEECH_CONFIG.SUPPORTED_SAMPLE_RATES.includes(v),
      M.INVALID_SAMPLE_RATE
    )
    .optional(),
  encoding: z
    .enum(SPEECH_CONFIG.SUPPORTED_ENCODINGS, errorMap(M.INVALID_ENCODING))
    .optional(),
  enableAutomaticPunctuation: booleanField.optional(),
  enableWordTimeOffsets: booleanField.optional(),
  model: z.enum(SPEECH_CONFIG.SUPPORTED_MODELS, errorMap(M.INVALID_MODEL)).optional()
})

export type SpeechToTextBody = z.infer<typeof SpeechToTextBodySchema>

export class SpeechToTextBodyDTO extends createZodDto(SpeechToTextBodySchema) {}

// POST /speech/preview-voice (the mobile voice picker)
export const PreviewVoiceBodySchema = z.object({
  voiceName: z
    .string()
    .regex(/^[a-z]{2,3}-[A-Z]{2}-[A-Za-z0-9-]+$/, M.VOICE_NAME_INVALID)
    .optional(),
  sampleText: z
    .string()
    .min(1, M.SAMPLE_TEXT_INVALID)
    .max(200, M.SAMPLE_TEXT_INVALID)
    .optional()
})

export type PreviewVoiceBody = z.infer<typeof PreviewVoiceBodySchema>

export class PreviewVoiceBodyDTO extends createZodDto(PreviewVoiceBodySchema) {}

// ---- responses (output only)

export const SpeechToTextResSchema = resSchema(
  z.object({ transcript: z.string(), confidence: z.number(), languageCode: z.string() })
)

export type SpeechToTextRes = z.infer<typeof SpeechToTextResSchema>

export class SpeechToTextResDTO extends createZodDto(SpeechToTextResSchema) {}

export const SupportedLanguagesResSchema = resSchema(
  z.object({ languages: z.array(z.string()) })
)

export type SupportedLanguagesRes = z.infer<typeof SupportedLanguagesResSchema>

export class SupportedLanguagesResDTO extends createZodDto(SupportedLanguagesResSchema) {}

export const JapaneseVoicesResSchema = resSchema(
  z.object({
    voices: z.array(
      z.object({
        name: z.string(),
        ssmlGender: z.string(),
        naturalSampleRateHertz: z.number()
      })
    ),
    total: z.number()
  })
)

export type JapaneseVoicesRes = z.infer<typeof JapaneseVoicesResSchema>

export class JapaneseVoicesResDTO extends createZodDto(JapaneseVoicesResSchema) {}

// base64 audio; the mobile app plays it
export const PreviewVoiceResSchema = resSchema(
  z.object({ audio: z.string(), audioFormat: z.string() })
)

export type PreviewVoiceRes = z.infer<typeof PreviewVoiceResSchema>

export class PreviewVoiceResDTO extends createZodDto(PreviewVoiceResSchema) {}
