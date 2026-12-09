import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { PokemonSchema } from '@/modules/pokemon/entities/pokemon.entity'
import { resSchema } from '@/shared/utils/res-schema'
import { GachaStarType } from '@prisma/client'
import { z } from 'zod'
import {
  GachaItemSchema,
  GachaItemWithRelationsSchema,
  GetRandomGachaItemTypeSchema
} from '../entities/gacha-item.entity'

// Create multiple items: { bannerId, items: [{ starType, pokemons: [...] }] }

export const CreateGachaItemByStarTypeSchema = z.object({
  starType: z.nativeEnum(GachaStarType),
  pokemons: z.array(z.number())
})

export const CreateWithListItemBodySchema = z.object({
  bannerId: z.number(),
  items: z.array(CreateGachaItemByStarTypeSchema)
})

export type CreateWithListItemBody = z.infer<typeof CreateWithListItemBodySchema>

export class CreateWithListItemBodyDTO extends createZodDto(
  CreateWithListItemBodySchema
) {}

// Update multiple items: { bannerId, items: [{ starType, pokemons: [...] }] }

export const UpdateWithListItemBodySchema = z.object({
  bannerId: z.number(),
  items: z.array(CreateGachaItemByStarTypeSchema).min(1)
})

export type UpdateWithListGachaItemBody = z.infer<typeof UpdateWithListItemBodySchema>

export type UpdateWithListItemBody = z.infer<typeof UpdateWithListItemBodySchema>

export class UpdateWithListItemBodyDTO extends createZodDto(
  UpdateWithListItemBodySchema
) {}

export const GetRamdomAmountGachaItemsBodySchema = z.object({
  bannerId: z.number(),
  items: z.array(GetRandomGachaItemTypeSchema)
})

export type GetRamdomAmountGachaItemsBody = z.infer<
  typeof GetRamdomAmountGachaItemsBodySchema
>

export class GetRamdomAmountGachaItemsBodyDTO extends createZodDto(
  GetRamdomAmountGachaItemsBodySchema
) {}

export const GetRandomGachaItemsResSchema = resSchema(
  z.object({
    bannerId: z.number(),
    items: z.array(
      z.object({
        starType: z.nativeEnum(GachaStarType),
        pokemons: z.array(PokemonSchema)
      })
    )
  })
)

export type GetRandomGachaItemsRes = z.infer<typeof GetRandomGachaItemsResSchema>

export class GetRandomGachaItemsResDTO extends createZodDto(
  GetRandomGachaItemsResSchema
) {}

export const CreateWithListItemResSchema = resSchema(z.array(GachaItemSchema))

export type CreateWithListItemRes = z.infer<typeof CreateWithListItemResSchema>

export class CreateWithListItemResDTO extends createZodDto(CreateWithListItemResSchema) {}

export const UpdateWithListItemResSchema = resSchema(z.array(GachaItemSchema))

export type UpdateWithListItemRes = z.infer<typeof UpdateWithListItemResSchema>

export class UpdateWithListItemResDTO extends createZodDto(UpdateWithListItemResSchema) {}

// ============ QUERY SCHEMAS ============

export const GetGachaItemParamsSchema = z.object({
  gachaItemId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetGachaItemParams = z.infer<typeof GetGachaItemParamsSchema>

export class GetGachaItemParamsDTO extends createZodDto(GetGachaItemParamsSchema) {}

export const GetGachaItemDetailResSchema = resSchema(GachaItemWithRelationsSchema)

export type GetGachaItemDetailRes = z.infer<typeof GetGachaItemDetailResSchema>

export class GetGachaItemDetailResDTO extends createZodDto(GetGachaItemDetailResSchema) {}
