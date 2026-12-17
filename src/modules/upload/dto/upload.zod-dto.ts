import { UploadMessage as M } from '@/i18n/message-keys'
import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

const errorMap = (message: string) => ({ errorMap: () => ({ message }) })

export const UploadFileTypeSchema = z.enum(
  ['image', 'audio', 'video', 'document'],
  errorMap(M.TYPE_INVALID)
)

export type UploadFileType = z.infer<typeof UploadFileTypeSchema>

const folderNameSchema = z
  .string({ required_error: M.FOLDER_NAME_REQUIRED })
  .min(1, M.FOLDER_NAME_REQUIRED)
  .max(50, M.FOLDER_NAME_INVALID)
  .regex(/^[a-zA-Z0-9_-]+$/, M.FOLDER_NAME_INVALID)

// POST /upload/generate-upload-url
export const GenerateUploadUrlBodySchema = z
  .object({
    fileName: z.string().min(1, M.FILE_NAME_INVALID).max(255, M.FILE_NAME_INVALID),
    fileType: UploadFileTypeSchema,
    folderName: folderNameSchema,
    mimeType: z
      .string()
      .min(1, M.MIME_TYPE_INVALID)
      .regex(/^[a-z]+\/[a-z0-9\-\+]+$/i, M.MIME_TYPE_INVALID),
    fileSize: z
      .number({ invalid_type_error: M.FILE_SIZE_INVALID })
      .min(1, M.FILE_SIZE_INVALID)
      .max(100 * 1024 * 1024, M.FILE_SIZE_INVALID)
  })
  .strict()

export type GenerateUploadUrlBody = z.infer<typeof GenerateUploadUrlBodySchema>

export class GenerateUploadUrlBodyDTO extends createZodDto(GenerateUploadUrlBodySchema) {}

export const GenerateUploadUrlResSchema = resSchema(
  z.object({
    uploadUrl: z.string().url(),
    fileUrl: z.string().url(),
    publicId: z.string(),
    expiresAt: z.string() // ISO timestamp
  })
)

export type GenerateUploadUrlRes = z.infer<typeof GenerateUploadUrlResSchema>

export class GenerateUploadUrlResDTO extends createZodDto(GenerateUploadUrlResSchema) {}

// POST /upload/image (the mobile app sends any folder name it likes: only required)
export const UploadImageBodySchema = z
  .object({
    folderName: z
      .string({ required_error: M.FOLDER_NAME_REQUIRED })
      .min(1, M.FOLDER_NAME_REQUIRED)
  })
  .strict()

export type UploadImageBody = z.infer<typeof UploadImageBodySchema>

export class UploadImageBodyDTO extends createZodDto(UploadImageBodySchema) {}

// POST /upload/file (the file itself comes through multer)
export const UploadFileBodySchema = z
  .object({
    folderName: folderNameSchema,
    type: UploadFileTypeSchema.optional().default('image')
  })
  .strict()

export type UploadFileBody = z.infer<typeof UploadFileBodySchema>

export class UploadFileBodyDTO extends createZodDto(UploadFileBodySchema) {}

// POST /upload/vocabulary/files: the stored files they replace
export const UploadVocabularyFilesBodySchema = z
  .object({
    oldImageUrl: z.string().optional(),
    oldAudioUrl: z.string().optional()
  })
  .strict()

export type UploadVocabularyFilesBody = z.infer<typeof UploadVocabularyFilesBodySchema>

export class UploadVocabularyFilesBodyDTO extends createZodDto(
  UploadVocabularyFilesBodySchema
) {}

// Every single-file upload answers the stored file
export const UploadedFileResSchema = resSchema(
  z.object({
    url: z.string(),
    publicId: z.string().optional()
  })
)

export type UploadedFileRes = z.infer<typeof UploadedFileResSchema>

export class UploadedFileResDTO extends createZodDto(UploadedFileResSchema) {}

export const UploadedVocabularyFilesResSchema = resSchema(
  z.object({
    imageUrl: z.string().optional(),
    audioUrl: z.string().optional()
  })
)

export type UploadedVocabularyFilesRes = z.infer<typeof UploadedVocabularyFilesResSchema>

export class UploadedVocabularyFilesResDTO extends createZodDto(
  UploadedVocabularyFilesResSchema
) {}
