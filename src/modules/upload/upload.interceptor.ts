import {
  CallHandler,
  ExecutionContext,
  mixin,
  NestInterceptor,
  PayloadTooLargeException,
  Type
} from '@nestjs/common'
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express'
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface'
import { UploadFileTooLargeException } from './dto/upload.error'

// Nest turns multer's size limit into a PayloadTooLargeException with
// multer's English text; answer the translated upload error instead. Other
// multer errors (wrong field name, too many files) stay Nest's 400.
function translatingLimits(base: Type<NestInterceptor>): Type<NestInterceptor> {
  class UploadInterceptor extends base {
    async intercept(context: ExecutionContext, next: CallHandler) {
      try {
        return await super.intercept(context, next)
      } catch (error) {
        if (error instanceof PayloadTooLargeException)
          throw new UploadFileTooLargeException()
        throw error
      }
    }
  }
  return mixin(UploadInterceptor)
}

export const UploadFileInterceptor = (field: string, options?: MulterOptions) =>
  translatingLimits(FileInterceptor(field, options))

export const UploadFilesInterceptor = (
  field: string,
  maxCount: number,
  options?: MulterOptions
) => translatingLimits(FilesInterceptor(field, maxCount, options))
