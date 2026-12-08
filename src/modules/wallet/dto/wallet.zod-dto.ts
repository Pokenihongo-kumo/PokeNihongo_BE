import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { WalletMessage } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import { WalletSchema } from '../entities/wallet.entity'

export const CreateWalletBodySchema = WalletSchema.pick({
  userId: true,
  type: true,
  balance: true
}).strict()

export type CreateWalletBody = z.infer<typeof CreateWalletBodySchema>

export type CreatedWalletBody = z.infer<typeof CreateWalletBodySchema>

export class CreatedWalletBodyDTO extends createZodDto(CreateWalletBodySchema) {}

export const CreateWalletResSchema = resSchema(WalletSchema)

export type CreateWalletRes = z.infer<typeof CreateWalletResSchema>

export class CreateWalletResDTO extends createZodDto(CreateWalletResSchema) {}

export const UpdateWalletBodySchema = CreateWalletBodySchema

export type UpdateWalletBody = z.infer<typeof UpdateWalletBodySchema>

export class UpdateWalletBodyDTO extends createZodDto(UpdateWalletBodySchema) {}

export const UpdateWalletResSchema = CreateWalletResSchema

export type UpdateWalletRes = z.infer<typeof UpdateWalletResSchema>

export class UpdateWalletResDTO extends createZodDto(UpdateWalletResSchema) {}

export const GetWalletParamsSchema = z
  .object({
    walletId: checkIdSchema(WalletMessage.INVALID_DATA)
  })
  .strict()

export type GetWalletParams = z.infer<typeof GetWalletParamsSchema>

export class GetWalletParamsDTO extends createZodDto(GetWalletParamsSchema) {}

export const GetWalletDetailResSchema = CreateWalletResSchema

export type GetWalletDetailRes = z.infer<typeof GetWalletDetailResSchema>

export class GetWalletDetailResDTO extends createZodDto(GetWalletDetailResSchema) {}

export const GetWalletsWithUserResSchema = resSchema(z.array(WalletSchema))

export type GetWalletsWithUserRes = z.infer<typeof GetWalletsWithUserResSchema>

export class GetWalletsWithUserResDTO extends createZodDto(GetWalletsWithUserResSchema) {}
