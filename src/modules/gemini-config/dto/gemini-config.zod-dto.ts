import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'
import { GeminiConfigType } from '@prisma/client'
import { GeminiConfigSchema } from '../entities/gemini-config.entity'
import { GeminiConfigModelSchema } from '../entities/gemini-config-model.entity'
import { GeminiModelSchema, GeminiPresetSchema } from '../entities/gemini-model.entity'
import { GeminiServiceConfigSchema } from '../entities/gemini-service-config.entity'
import {
  CreateGeminiConfigModelBodySchema,
  GeminiConfigModelResSchema,
  UpdateGeminiConfigModelBodySchema
} from './gemini-config-model.zod-dto'

// GeminiConfigModel DTOs
export type CreateGeminiConfigModelBody = z.infer<
  typeof CreateGeminiConfigModelBodySchema
>

export class CreateGeminiConfigModelBodyDTO extends createZodDto(
  CreateGeminiConfigModelBodySchema
) {}

export type UpdateGeminiConfigModelBody = z.infer<
  typeof UpdateGeminiConfigModelBodySchema
>

export class UpdateGeminiConfigModelBodyDTO extends createZodDto(
  UpdateGeminiConfigModelBodySchema
) {}

export type GeminiConfigModelRes = z.infer<typeof GeminiConfigModelResSchema>

export class GeminiConfigModelResDTO extends createZodDto(GeminiConfigModelResSchema) {}

export const CreateGeminiConfigBodySchema = GeminiConfigSchema.pick({
  geminiConfigModelId: true,
  prompt: true,
  isActive: true
}).strict()

export type CreateGeminiConfigBody = z.infer<typeof CreateGeminiConfigBodySchema>

export class CreateGeminiConfigBodyDTO extends createZodDto(
  CreateGeminiConfigBodySchema
) {}

export const CreateGeminiConfigResSchema = resSchema(GeminiConfigSchema)

export type CreateGeminiConfigRes = z.infer<typeof CreateGeminiConfigResSchema>

export class CreateGeminiConfigResDTO extends createZodDto(CreateGeminiConfigResSchema) {}

export const UpdateGeminiConfigBodySchema =
  CreateGeminiConfigBodySchema.partial().strict()

export type UpdateGeminiConfigBody = z.infer<typeof UpdateGeminiConfigBodySchema>

export class UpdateGeminiConfigBodyDTO extends createZodDto(
  UpdateGeminiConfigBodySchema
) {}

export const UpdateGeminiConfigResSchema = CreateGeminiConfigResSchema

export type UpdateGeminiConfigRes = z.infer<typeof UpdateGeminiConfigResSchema>

export class UpdateGeminiConfigResDTO extends createZodDto(UpdateGeminiConfigResSchema) {}

export const GetParamsGeminiConfigSchema = z.object({
  geminiConfigId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID)
})

export type GetParamsGeminiConfig = z.infer<typeof GetParamsGeminiConfigSchema>

export class GetParamsGeminiConfigDTO extends createZodDto(GetParamsGeminiConfigSchema) {}

export const GetGeminiConfigResSchema = resSchema(GeminiConfigSchema)

export type GetGeminiConfigRes = z.infer<typeof GetGeminiConfigResSchema>

export class GetGeminiConfigResDTO extends createZodDto(GetGeminiConfigResSchema) {}

const idParam = checkIdSchema(ENTITY_MESSAGE.INVALID_ID)

// /config-models/:id and /service-configs/:id (a non-number id was a 500)
export const IdParamsSchema = z.object({ id: idParam })

export type IdParams = z.infer<typeof IdParamsSchema>

export class IdParamsDTO extends createZodDto(IdParamsSchema) {}

// The config model page reads geminiModel.key and preset.name (the plain
// model schema dropped them)
export const GeminiConfigModelDetailResSchema = resSchema(
  GeminiConfigModelSchema.extend({
    geminiModel: GeminiModelSchema,
    preset: GeminiPresetSchema.nullable()
  })
)

export type GeminiConfigModelDetailRes = z.infer<typeof GeminiConfigModelDetailResSchema>

export class GeminiConfigModelDetailResDTO extends createZodDto(
  GeminiConfigModelDetailResSchema
) {}

// PATCH /config-models/:id/policy: { policy } as the web sends it; a body
// without "policy" is taken as the policy itself when it has purpose/entities
export const SetConfigModelPolicyBodySchema = z
  .object({
    policy: z.record(z.unknown()).optional(),
    purpose: z.string().optional(),
    entities: z.array(z.unknown()).optional()
  })
  .passthrough()

export type SetConfigModelPolicyBody = z.infer<typeof SetConfigModelPolicyBodySchema>

export class SetConfigModelPolicyBodyDTO extends createZodDto(
  SetConfigModelPolicyBodySchema
) {}

export const ApplyPresetBodySchema = z.object({ presetKey: z.string().min(1) }).strict()

export type ApplyPresetBody = z.infer<typeof ApplyPresetBodySchema>

export class ApplyPresetBodyDTO extends createZodDto(ApplyPresetBodySchema) {}

export const ApplyPresetResSchema = resSchema(
  z.object({ updated: GeminiConfigModelSchema, preset: GeminiPresetSchema })
)

export type ApplyPresetRes = z.infer<typeof ApplyPresetResSchema>

export class ApplyPresetResDTO extends createZodDto(ApplyPresetResSchema) {}

export const GeminiModelListResSchema = resSchema(z.array(GeminiModelSchema))

export type GeminiModelListRes = z.infer<typeof GeminiModelListResSchema>

export class GeminiModelListResDTO extends createZodDto(GeminiModelListResSchema) {}

export const SeedGeminiModelsResSchema = resSchema(
  z.object({ total: z.number(), models: z.array(GeminiModelSchema) })
)

export type SeedGeminiModelsRes = z.infer<typeof SeedGeminiModelsResSchema>

export class SeedGeminiModelsResDTO extends createZodDto(SeedGeminiModelsResSchema) {}

export const GeminiPresetListResSchema = resSchema(z.array(GeminiPresetSchema))

export type GeminiPresetListRes = z.infer<typeof GeminiPresetListResSchema>

export class GeminiPresetListResDTO extends createZodDto(GeminiPresetListResSchema) {}

// GET /admin/schema?q= : Prisma model names (filtered by q)
export const AdminSchemaQuerySchema = z.object({ q: z.string().optional() })

export type AdminSchemaQuery = z.infer<typeof AdminSchemaQuerySchema>

export class AdminSchemaQueryDTO extends createZodDto(AdminSchemaQuerySchema) {}

export const AdminSchemaResSchema = resSchema(z.array(z.string()))

export type AdminSchemaRes = z.infer<typeof AdminSchemaResSchema>

export class AdminSchemaResDTO extends createZodDto(AdminSchemaResSchema) {}

// GET /admin/schema/fields?entities=A,B : field names per known model
export const AdminSchemaFieldsQuerySchema = z.object({ entities: z.string().optional() })

export type AdminSchemaFieldsQuery = z.infer<typeof AdminSchemaFieldsQuerySchema>

export class AdminSchemaFieldsQueryDTO extends createZodDto(
  AdminSchemaFieldsQuerySchema
) {}

export const AdminSchemaFieldsResSchema = resSchema(z.record(z.array(z.string())))

export type AdminSchemaFieldsRes = z.infer<typeof AdminSchemaFieldsResSchema>

export class AdminSchemaFieldsResDTO extends createZodDto(AdminSchemaFieldsResSchema) {}

// Service configs: which prompt each AI service uses
export const CreateServiceConfigBodySchema = z
  .object({
    serviceType: z.nativeEnum(GeminiConfigType, {
      errorMap: () => ({ message: ENTITY_MESSAGE.INVALID_DATA })
    }),
    geminiConfigId: idParam,
    isDefault: z.boolean().optional(),
    isActive: z.boolean().optional()
  })
  .strict()

export type CreateServiceConfigBody = z.infer<typeof CreateServiceConfigBodySchema>

export class CreateServiceConfigBodyDTO extends createZodDto(
  CreateServiceConfigBodySchema
) {}

export const UpdateServiceConfigBodySchema = z
  .object({ geminiConfigId: idParam })
  .strict()

export type UpdateServiceConfigBody = z.infer<typeof UpdateServiceConfigBodySchema>

export class UpdateServiceConfigBodyDTO extends createZodDto(
  UpdateServiceConfigBodySchema
) {}

export const ToggleServiceConfigBodySchema = z.object({ isActive: z.boolean() }).strict()

export type ToggleServiceConfigBody = z.infer<typeof ToggleServiceConfigBodySchema>

export class ToggleServiceConfigBodyDTO extends createZodDto(
  ToggleServiceConfigBodySchema
) {}

export const ServiceConfigResSchema = resSchema(GeminiServiceConfigSchema)

export type ServiceConfigRes = z.infer<typeof ServiceConfigResSchema>

export class ServiceConfigResDTO extends createZodDto(ServiceConfigResSchema) {}

// With the prompt, its config model and vendor model (the web reads
// geminiConfig.geminiConfigModel.name)
const ServiceConfigWithConfigSchema = GeminiServiceConfigSchema.extend({
  geminiConfig: GeminiConfigSchema.extend({
    geminiConfigModel: GeminiConfigModelSchema.extend({ geminiModel: GeminiModelSchema })
  })
})

export const ServiceConfigDetailResSchema = resSchema(ServiceConfigWithConfigSchema)

export type ServiceConfigDetailRes = z.infer<typeof ServiceConfigDetailResSchema>

export class ServiceConfigDetailResDTO extends createZodDto(
  ServiceConfigDetailResSchema
) {}

export const ServiceConfigListResSchema = resSchema(
  z.array(ServiceConfigWithConfigSchema)
)

export type ServiceConfigListRes = z.infer<typeof ServiceConfigListResSchema>

export class ServiceConfigListResDTO extends createZodDto(ServiceConfigListResSchema) {}
