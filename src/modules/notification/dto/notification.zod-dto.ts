import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import { NotificationSchema } from '../entities/notification.entity'

// Create Schema

export const CreateNotificationBodySchema = NotificationSchema.pick({
  userId: true,
  titleKey: true,
  bodyKey: true,
  data: true,
  type: true
})

  .strict()

export type CreateNotificationBody = z.infer<typeof CreateNotificationBodySchema>

export class CreateNotificationBodyDTO extends createZodDto(
  CreateNotificationBodySchema
) {}

export const CreateNotificationResSchema = resSchema(NotificationSchema)

// Response DTOs

export type CreateNotificationRes = z.infer<typeof CreateNotificationResSchema>

export class CreateNotificationResDTO extends createZodDto(CreateNotificationResSchema) {}

// Update Schema

export const UpdateNotificationBodySchema = NotificationSchema.pick({
  titleKey: true,
  bodyKey: true,
  data: true,
  isRead: true
})
  .partial()
  .strict()

export type UpdateNotificationBody = z.infer<typeof UpdateNotificationBodySchema>

export class UpdateNotificationBodyDTO extends createZodDto(
  UpdateNotificationBodySchema
) {}

export const UpdateNotificationResSchema = CreateNotificationResSchema

export type UpdateNotificationRes = z.infer<typeof UpdateNotificationResSchema>

export class UpdateNotificationResDTO extends createZodDto(UpdateNotificationResSchema) {}

// Query Schema

export const GetNotificationParamsSchema = z.object({
  notificationId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetNotificationParams = z.infer<typeof GetNotificationParamsSchema>

export class GetNotificationParamsDTO extends createZodDto(GetNotificationParamsSchema) {}

export const UpdateNotificationReadListBodySchema = z
  .object({
    notificationIds: z.array(checkIdSchema(ENTITY_MESSAGE.INVALID_ID)).min(1)
  })
  .strict()

export type UpdateNotificationReadListBody = z.infer<
  typeof UpdateNotificationReadListBodySchema
>

export class UpdateNotificationReadListBodyDTO extends createZodDto(
  UpdateNotificationReadListBodySchema
) {}

export const UpdateNotificationReadListResSchema = resSchema(z.array(NotificationSchema))

export type UpdateNotificationReadListRes = z.infer<
  typeof UpdateNotificationReadListResSchema
>

export class UpdateNotificationReadListResDTO extends createZodDto(
  UpdateNotificationReadListResSchema
) {}

// A notification with its title and body translated
export const NotificationTranslatedSchema = NotificationSchema.extend({
  title: z.string().nullable(),
  body: z.string().nullable()
})

export const GetNotificationDetailResSchema = resSchema(NotificationTranslatedSchema)

export type GetNotificationDetailRes = z.infer<typeof GetNotificationDetailResSchema>

export class GetNotificationDetailResDTO extends createZodDto(
  GetNotificationDetailResSchema
) {}
