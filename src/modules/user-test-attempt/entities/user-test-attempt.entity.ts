import { TestAttemptStatus as PrismaTestAttemptStatus } from '@prisma/client'
import { z } from 'zod'

// TestAttemptStatus enum
export const TestAttemptStatusSchema = z.nativeEnum(PrismaTestAttemptStatus)
// UserTestAttempt schema
export const UserTestAttemptSchema = z.object({
  id: z.number(),
  userId: z.number(),
  testId: z.number(),
  status: TestAttemptStatusSchema,
  time: z.number().optional().nullable(),
  score: z.number().optional().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})
export type UserTestAttempt = z.infer<typeof UserTestAttemptSchema>
