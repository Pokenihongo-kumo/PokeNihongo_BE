import { applyDecorators } from '@nestjs/common'
import { ApiResponse } from '@nestjs/swagger'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

// Swagger: the error answers of a route in one line, `@ApiErrors(404, 409)`.
// Every error goes through ApiExceptionFilter, so they share one body:
// statusCode, error (the HTTP status name), message (translated from
// errorKey by Accept-Language); 422 adds the field errors. On a controller
// it documents every route (401/403 of the global guard).

export const ApiErrorResSchema = z.object({
  statusCode: z.number(),
  error: z.string(),
  message: z.string()
})

export type ApiErrorRes = z.infer<typeof ApiErrorResSchema>

export class ApiErrorResDTO extends createZodDto(ApiErrorResSchema) {}

export const ApiValidationErrorResSchema = ApiErrorResSchema.extend({
  errors: z.array(z.object({ field: z.string(), message: z.string() }))
})

export type ApiValidationErrorRes = z.infer<typeof ApiValidationErrorResSchema>

export class ApiValidationErrorResDTO extends createZodDto(ApiValidationErrorResSchema) {}

const DESCRIPTION = {
  400: 'Request not allowed in the current state',
  401: 'Missing or invalid access token',
  403: 'The role has no permission for this route',
  404: 'Not found',
  409: 'Conflicts with an existing record',
  422: 'Invalid body, query or params (field errors in `errors`)',
  502: 'An outside provider failed',
  503: 'An outside service is unavailable'
} as const

export type ApiErrorStatus = keyof typeof DESCRIPTION

export const ApiErrors = (...statuses: ApiErrorStatus[]) =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: DESCRIPTION[status],
        type: status === 422 ? ApiValidationErrorResDTO : ApiErrorResDTO
      })
    )
  )
