import { z } from 'zod'

// A vendor model (GeminiModel row), e.g. gemini-2.5-pro
export const GeminiModelSchema = z.object({
  id: z.number(),
  provider: z.string(),
  key: z.string(),
  displayName: z.string(),
  description: z.string().nullable(),
  isEnabled: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date()
})

// Sampling parameters shared by config models (GeminiModelPreset row)
export const GeminiPresetSchema = z.object({
  id: z.number(),
  key: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  temperature: z.number().nullable(),
  topP: z.number().nullable(),
  topK: z.number().nullable(),
  isEnabled: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date()
})
