import { z } from 'zod'

// Grammar Usage Entity Types
export const GrammarUsageSchema = z.object({
  id: z.number(),
  grammarId: z.number(),
  explanationKey: z.string(),
  exampleSentenceJp: z.string(),
  exampleSentenceKey: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export const GrammarUsageWithGrammarSchema = GrammarUsageSchema.extend({
  grammar: z
    .object({
      id: z.number(),
      structure: z.string(),
      level: z.string()
    })
    .optional()
})
