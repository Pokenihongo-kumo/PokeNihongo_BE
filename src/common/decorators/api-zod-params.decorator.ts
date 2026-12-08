import { applyDecorators } from '@nestjs/common'
import { ApiParam, ApiQuery } from '@nestjs/swagger'
import { zodToOpenAPI } from 'nestjs-zod'
import { z } from 'zod'

// Swagger: query and path parameters from a Zod DTO. nestjs-zod 4.3.1 turns a
// @Body() DTO into a schema but leaves @Query()/@Param() DTOs undocumented;
// these list each field of the DTO's object schema (name, required, schema).
// Until @ZodResponse (D-SD1) replaces them.

type ZodDtoClass = { schema: z.ZodTypeAny }

const fieldsOf = (dto: ZodDtoClass) => {
  let schema = dto.schema
  while (schema instanceof z.ZodEffects) schema = schema.innerType()
  if (!(schema instanceof z.ZodObject)) throw new Error('expected a Zod object schema')
  return Object.entries(schema.shape as Record<string, z.ZodTypeAny>).map(
    ([name, field]) => ({
      name,
      required: !field.isOptional(),
      schema: zodToOpenAPI(field) as Record<string, unknown>
    })
  )
}

export const ApiQueryOf = (dto: ZodDtoClass) =>
  applyDecorators(...fieldsOf(dto).map((f) => ApiQuery(f)))

export const ApiParamsOf = (dto: ZodDtoClass) =>
  applyDecorators(...fieldsOf(dto).map((f) => ApiParam({ ...f, required: true })))
