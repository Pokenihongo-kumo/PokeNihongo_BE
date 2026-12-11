import { GeminiConfigType } from '@prisma/client'
import { z } from 'zod'

// Which prompt (GeminiConfig) a service uses (GeminiServiceConfig row)
export const GeminiServiceConfigSchema = z.object({
  id: z.number(),
  serviceType: z.nativeEnum(GeminiConfigType),
  geminiConfigId: z.number(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date()
})
