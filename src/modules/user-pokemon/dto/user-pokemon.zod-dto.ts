import { createZodDto } from 'nestjs-zod'
import { checkIdSchema } from '@/common/utils/id.validation'
import { UserPokemonMessage } from '@/i18n/message-keys'
import { PaginationQuerySchema } from '@/shared/models/request.model'
import { resSchema } from '@/shared/utils/res-schema'
import { z } from 'zod'
import {
  GetUserPokemonByPokemonIdwithListOwnershipSchema,
  UserPokemonSchema
} from '../entities/user-pokemon.entity'

// Create Schema

export const CreateUserPokemonBodySchema = z
  .object({
    pokemonId: z.number().min(1, UserPokemonMessage.INVALID_ID),
    nickname: z
      .string()
      .max(50, UserPokemonMessage.INVALID_NICKNAME)
      .nullable()
      .optional(),
    isMain: z.boolean().optional()
  })
  .strict()

export type CreateUserPokemonBody = z.infer<typeof CreateUserPokemonBodySchema>

export class CreateUserPokemonBodyDTO extends createZodDto(CreateUserPokemonBodySchema) {}

export const CreateUserPokemonResSchema = resSchema(UserPokemonSchema)

// Response DTOs

export type CreateUserPokemonRes = z.infer<typeof CreateUserPokemonResSchema>

export class CreateUserPokemonResDTO extends createZodDto(CreateUserPokemonResSchema) {}

// Update Schema

export const UpdateUserPokemonBodySchema = z
  .object({
    isEvolved: z.boolean().optional(),
    exp: z.number().min(0, UserPokemonMessage.INVALID_EXP).optional(),
    nickname: z
      .string()
      .max(50, UserPokemonMessage.INVALID_NICKNAME)
      .nullable()
      .optional(),
    isMain: z.boolean().optional()
  })
  .strict()

export type UpdateUserPokemonBody = z.infer<typeof UpdateUserPokemonBodySchema>

export class UpdateUserPokemonBodyDTO extends createZodDto(UpdateUserPokemonBodySchema) {}

export const UpdateUserPokemonResSchema = CreateUserPokemonResSchema

export type UpdateUserPokemonRes = z.infer<typeof UpdateUserPokemonResSchema>

export class UpdateUserPokemonResDTO extends createZodDto(UpdateUserPokemonResSchema) {}

// Query Schema

export const GetUserPokemonParamsSchema = z.object({
  userPokemonId: checkIdSchema(UserPokemonMessage.INVALID_ID)
})

export type GetUserPokemonParams = z.infer<typeof GetUserPokemonParamsSchema>

export class GetUserPokemonParamsDTO extends createZodDto(GetUserPokemonParamsSchema) {}

// The app's Pokemon list: hasPokemon true/false filters owned ones

export const GetUserPokemonListWithUserQuerySchema = PaginationQuerySchema.extend({
  hasPokemon: z
    .enum(['true', 'false'], {
      errorMap: () => ({ message: UserPokemonMessage.INVALID_HAS_POKEMON })
    })
    .transform((value) => value === 'true')
    .optional()
})

export type GetUserPokemonListWithUserQuery = z.infer<
  typeof GetUserPokemonListWithUserQuerySchema
>

export class GetUserPokemonListWithUserQueryDTO extends createZodDto(
  GetUserPokemonListWithUserQuerySchema
) {}

export const GetUserPokemonByPokemonIdParamsSchema = z.object({
  pokemonId: checkIdSchema(UserPokemonMessage.INVALID_POKEMON_ID)
})

export type GetUserPokemonByPokemonIdParams = z.infer<
  typeof GetUserPokemonByPokemonIdParamsSchema
>

export class GetUserPokemonByPokemonIdParamsDTO extends createZodDto(
  GetUserPokemonByPokemonIdParamsSchema
) {}

export const GetUserPokemonDetailResSchema = resSchema(
  z.object({
    ...UserPokemonSchema.shape,
    user: z
      .object({
        id: z.number(),
        name: z.string(),
        email: z.string()
      })
      .optional(),
    pokemon: z
      .object({
        id: z.number(),
        pokedex_number: z.number(),
        nameJp: z.string(),
        nameTranslations: z.any(),
        description: z.string().nullable(),
        conditionLevel: z.number().nullable(),
        imageUrl: z.string().nullable(),
        rarity: z.string(),
        types: z
          .array(
            z.object({
              id: z.number(),
              type_name: z.string(),
              display_name: z.any(),
              color_hex: z.string()
            })
          )
          .optional(),
        weaknesses: z
          .array(
            z.object({
              id: z.number(),
              type_name: z.string(),
              display_name: z.any(),
              color_hex: z.string(),
              effectiveness_multiplier: z.number()
            })
          )
          .optional()
          .nullable(),
        nextPokemons: z
          .array(
            z.object({
              id: z.number(),
              pokedex_number: z.number(),
              nameJp: z.string(),
              nameTranslations: z.any(),
              description: z.string().nullable(),
              conditionLevel: z.number().nullable(),
              isStarted: z.boolean().nullable(),
              imageUrl: z.string().nullable(),
              rarity: z.string(),
              types: z
                .array(
                  z.object({
                    id: z.number(),
                    type_name: z.string(),
                    display_name: z.any(),
                    color_hex: z.string()
                  })
                )
                .optional(),
              weaknesses: z
                .array(
                  z.object({
                    id: z.number(),
                    type_name: z.string(),
                    display_name: z.any(),
                    color_hex: z.string(),
                    effectiveness_multiplier: z.number()
                  })
                )
                .optional()
                .nullable(),
              nextPokemons: z
                .array(
                  z.object({
                    id: z.number(),
                    pokedex_number: z.number(),
                    nameJp: z.string(),
                    nameTranslations: z.any(),
                    description: z.string().nullable(),
                    conditionLevel: z.number().nullable(),
                    isStarted: z.boolean().nullable(),
                    imageUrl: z.string().nullable(),
                    rarity: z.string(),
                    types: z
                      .array(
                        z.object({
                          id: z.number(),
                          type_name: z.string(),
                          display_name: z.any(),
                          color_hex: z.string()
                        })
                      )
                      .optional()
                      .nullable(),
                    weaknesses: z
                      .array(
                        z.object({
                          id: z.number(),
                          type_name: z.string(),
                          display_name: z.any(),
                          color_hex: z.string(),
                          effectiveness_multiplier: z.number()
                        })
                      )
                      .optional()
                      .nullable()
                  })
                )
                .optional()
                .nullable()
            })
          )
          .optional(),
        previousPokemons: z
          .array(
            z.object({
              id: z.number(),
              pokedex_number: z.number(),
              nameJp: z.string(),
              nameTranslations: z.any(),
              description: z.string().nullable(),
              conditionLevel: z.number().nullable(),
              isStarted: z.boolean().nullable(),
              imageUrl: z.string().nullable(),
              rarity: z.string(),
              types: z
                .array(
                  z.object({
                    id: z.number(),
                    type_name: z.string(),
                    display_name: z.any(),
                    color_hex: z.string()
                  })
                )
                .optional()
                .nullable(),
              weaknesses: z
                .array(
                  z.object({
                    id: z.number(),
                    type_name: z.string(),
                    display_name: z.any(),
                    color_hex: z.string(),
                    effectiveness_multiplier: z.number()
                  })
                )
                .optional()
                .nullable()
            })
          )
          .optional()
          .nullable()
      })
      .optional()
      .nullable()
  })
)

export type GetUserPokemonDetailRes = z.infer<typeof GetUserPokemonDetailResSchema>

export class GetUserPokemonDetailResDTO extends createZodDto(
  GetUserPokemonDetailResSchema
) {}

export const GetUserPokemonStatsResSchema = resSchema(
  z.object({
    ownershipPercentage: z.number(),
    userPokemonsCount: z.number(),
    totalPokemons: z.number()
  })
)

export type GetUserPokemonStatsRes = z.infer<typeof GetUserPokemonStatsResSchema>

export class GetUserPokemonStatsResDTO extends createZodDto(
  GetUserPokemonStatsResSchema
) {}

export const GetUserPokemonByPokemonIdwithListOwnershipResSchema = resSchema(
  GetUserPokemonByPokemonIdwithListOwnershipSchema
)

export type GetUserPokemonByPokemonIdwithListOwnershipRes = z.infer<
  typeof GetUserPokemonByPokemonIdwithListOwnershipResSchema
>

export class GetUserPokemonByPokemonIdwithListOwnershipResDTO extends createZodDto(
  GetUserPokemonByPokemonIdwithListOwnershipResSchema
) {}

// ---- responses (output only)

const ElementalTypeOutSchema = z.object({
  id: z.number(),
  type_name: z.string(),
  display_name: z.unknown(),
  color_hex: z.string()
})

// Each pokemon with its types and, when it has types, its weaknesses
export const MyUserPokemonListResSchema = resSchema(
  z.array(
    z.object({
      id: z.number(),
      userId: z.number(),
      pokemonId: z.number(),
      nickname: z.string().nullable(),
      exp: z.number(),
      isEvolved: z.boolean(),
      isMain: z.boolean(),
      deletedAt: z.date().nullable(),
      createdAt: z.date(),
      updatedAt: z.date(),
      pokemon: z.object({
        id: z.number(),
        pokedex_number: z.number(),
        nameJp: z.string(),
        nameTranslations: z.unknown(),
        description: z.string().nullable(),
        imageUrl: z.string().nullable(),
        rarity: z.string(),
        types: z.array(ElementalTypeOutSchema),
        weaknesses: z
          .array(ElementalTypeOutSchema.extend({ effectiveness_multiplier: z.number() }))
          .optional()
      }),
      user: z.object({ id: z.number(), name: z.string(), email: z.string() })
    })
  )
)

export type MyUserPokemonListRes = z.infer<typeof MyUserPokemonListResSchema>

export class MyUserPokemonListResDTO extends createZodDto(MyUserPokemonListResSchema) {}
