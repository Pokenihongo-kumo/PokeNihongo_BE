import { QueueStatus } from '@prisma/client'
import { z } from 'zod'
export const MatchQueueSchema = z.object({
  id: z.number(),
  userId: z.number(),
  userElo: z.number().min(0),
  status: z.nativeEnum(QueueStatus).default(QueueStatus.WAITING),
  deletedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export type MatchQueue = z.infer<typeof MatchQueueSchema>
type MatchQueueFieldType = keyof z.infer<typeof MatchQueueSchema>
