import { z } from 'zod'

// Grammar Entity Types
export const GrammarSchema = z.object({
  id: z.number(),
  structure: z.string(),
  level: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
})
