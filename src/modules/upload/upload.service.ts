import {
  FileStorage,
  StoredFile,
  StoredResourceType
} from '@/infrastructure/integrations/storage/file-storage.port'
import {
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException
} from '@nestjs/common'
import sharp from 'sharp'
import {
  UploadFileRequiredException,
  UploadFileTooLargeException,
  UploadFileTypeInvalidException,
  UploadPresignUnavailableException,
  UploadStorageException
} from './dto/upload.error'
import { GenerateUploadUrlBody, UploadFileType } from './dto/upload.zod-dto'

export interface UploadResult {
  url: string
  publicId?: string
}

const DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv'
]

// What a chosen upload type accepts, its size limit and its folder
const UPLOAD_TYPES: Record<
  UploadFileType,
  { accepts: (mime: string) => boolean; maxBytes: number; folder: string }
> = {
  image: {
    accepts: (m) => m.startsWith('image/'),
    maxBytes: 5 * 1024 * 1024,
    folder: 'images'
  },
  audio: {
    accepts: (m) => m.startsWith('audio/'),
    maxBytes: 10 * 1024 * 1024,
    folder: 'audio'
  },
  video: {
    accepts: (m) => m.startsWith('video/'),
    maxBytes: 50 * 1024 * 1024,
    folder: 'videos'
  },
  document: {
    accepts: (m) => DOCUMENT_TYPES.includes(m),
    maxBytes: 5 * 1024 * 1024,
    folder: 'documents'
  }
}

// A typed upload error goes out as it is; anything else from storage is a 502
const storageError = (error: unknown) =>
  error instanceof HttpException ? error : new UploadStorageException()

// Upload rules (which files, which folder, resize, timeouts, messages); the
// file itself goes to the FileStorage port (integration-ports plan I3)
@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name)

  constructor(private readonly fileStorage: FileStorage) {}

  private isImageFile(mimetype: string): boolean {
    return mimetype.startsWith('image/')
  }

  private isAudioFile(mimetype: string): boolean {
    return mimetype.startsWith('audio/')
  }

  private isVideoFile(mimetype: string): boolean {
    return mimetype.startsWith('video/')
  }

  // the folder sorting also counts slides as documents (the typed upload does not)
  private isDocumentFile(mimetype: string): boolean {
    return (
      DOCUMENT_TYPES.includes(mimetype) ||
      mimetype === 'application/vnd.ms-powerpoint' ||
      mimetype ===
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    )
  }

  private getFileTypeFromMimetype(mimetype: string): string {
    if (this.isImageFile(mimetype)) {
      return 'images'
    }
    if (this.isAudioFile(mimetype)) {
      return 'audio'
    }
    if (this.isVideoFile(mimetype)) {
      return 'videos'
    }
    if (this.isDocumentFile(mimetype)) {
      return 'documents'
    }
    return 'others'
  }

  async resizeImage(file: Express.Multer.File): Promise<Buffer> {
    try {
      // Validate file buffer
      if (!file.buffer || file.buffer.length === 0) {
        this.logger.warn(`File buffer is empty for ${file.originalname}, skipping resize`)
        return file.buffer
      }

      // Check if it's a valid image format
      const supportedFormats = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp'
      ]
      if (!supportedFormats.includes(file.mimetype)) {
        this.logger.warn(`Unsupported image format: ${file.mimetype}, skipping resize`)
        return file.buffer
      }

      this.logger.log(
        `Resizing image: ${file.originalname}, size: ${file.buffer.length} bytes, mimetype: ${file.mimetype}`
      )

      return await sharp(file.buffer)
        .resize({ width: 800, height: 800, fit: 'inside' }) // Resize về 800x800, giữ tỷ lệ
        .toBuffer()
    } catch (error) {
      this.logger.warn(
        `Error resizing image ${file.originalname}, using original: ${error.message}`
      )
      return file.buffer // Return original buffer if resize fails
    }
  }

  // One storing path for every upload variant below: resize images when asked,
  // then hand the buffer to the storage port
  private async store(
    file: Express.Multer.File,
    options: {
      folder: string
      resourceType: StoredResourceType
      timeoutMs: number
      resize: boolean
      tags?: string[]
      buffer?: Buffer
    }
  ): Promise<StoredFile> {
    let buffer = options.buffer ?? file.buffer
    if (options.resize) {
      try {
        buffer = await this.resizeImage(file)
      } catch (error) {
        this.logger.warn(`Failed to resize image, using original: ${error.message}`)
        buffer = file.buffer
      }
    }
    return this.fileStorage.put({
      buffer,
      folder: options.folder,
      resourceType: options.resourceType,
      timeoutMs: options.timeoutMs,
      tags: options.tags,
      originalName: file.originalname
    })
  }

  async uploadFile(
    file: Express.Multer.File,
    folder: string = 'uploads'
  ): Promise<UploadResult> {
    if (!file) throw new UploadFileRequiredException()
    const startTime = Date.now()
    this.logger.log(`Starting upload for file: ${file.originalname} to folder: ${folder}`)
    const image = this.isImageFile(file.mimetype)
    // Cloudinary treats audio as video resource type
    const resourceType: StoredResourceType = image
      ? 'image'
      : this.isAudioFile(file.mimetype)
        ? 'video'
        : 'raw'
    try {
      const stored = await this.store(file, {
        folder,
        resourceType,
        timeoutMs: 60000,
        resize: image
      })
      this.logger.log(
        `Upload completed for ${file.originalname} in ${Date.now() - startTime}ms`
      )
      return { url: stored.url, publicId: stored.publicId }
    } catch (error) {
      this.logger.error(`Upload failed for ${file.originalname}: ${error.message}`)
      throw storageError(error)
    }
  }

  /**
   * Upload file và tự động phân loại vào thư mục theo loại file
   * @param file File cần upload
   * @param baseFolder Thư mục gốc (mặc định: 'uploads')
   * @param customFolder Thư mục tùy chọn thay vì phân loại tự động
   * @returns UploadResult với thông tin file đã upload
   */
  async uploadFileByType(
    file: Express.Multer.File,
    baseFolder: string = 'uploads',
    customFolder?: string
  ): Promise<UploadResult> {
    if (!file) throw new UploadFileRequiredException()
    const startTime = Date.now()
    const fileType = customFolder || this.getFileTypeFromMimetype(file.mimetype)
    const folder = `${baseFolder}/${fileType}`
    this.logger.log(
      `Starting auto-categorized upload for file: ${file.originalname} (${file.mimetype}) to folder: ${folder}`
    )
    const image = this.isImageFile(file.mimetype)
    const audio = this.isAudioFile(file.mimetype)
    const video = this.isVideoFile(file.mimetype)
    try {
      const stored = await this.store(file, {
        folder,
        // Cloudinary treats both audio and video as 'video'; documents are 'raw'
        resourceType: image ? 'image' : audio || video ? 'video' : 'raw',
        timeoutMs: video ? 180000 : audio ? 120000 : 60000,
        resize: image,
        tags: [fileType, baseFolder]
      })
      this.logger.log(
        `Auto-categorized upload completed for ${file.originalname} (${fileType}) in ${Date.now() - startTime}ms`
      )
      return { url: stored.url, publicId: stored.publicId }
    } catch (error) {
      this.logger.error(
        `Auto-categorized upload failed for ${file.originalname}: ${error.message}`
      )
      throw storageError(error)
    }
  }

  // POST /upload/file: the file must match the chosen type and its size limit;
  // it goes to <folderName>/<the type's folder>
  async uploadOfType(
    file: Express.Multer.File | undefined,
    folderName: string,
    type: UploadFileType
  ): Promise<UploadResult> {
    if (!file) throw new UploadFileRequiredException()
    const rule = UPLOAD_TYPES[type]
    if (!rule.accepts(file.mimetype)) throw new UploadFileTypeInvalidException()
    if (file.size > rule.maxBytes) throw new UploadFileTooLargeException()
    return this.uploadFileByType(file, folderName, rule.folder)
  }

  // The old file is deleted first; a failed delete does not stop the upload
  private async replaceOld(oldUrl: string | undefined, folder: string, what: string) {
    if (!oldUrl) return
    try {
      await this.deleteFile(oldUrl, folder)
      this.logger.log(`Deleted old ${what}`)
    } catch (error) {
      this.logger.warn(`Failed to delete old ${what}: ${error.message}`)
    }
  }

  async uploadVocabularyImage(
    file: Express.Multer.File | undefined,
    oldImageUrl?: string
  ): Promise<string> {
    if (!file?.buffer?.length) throw new UploadFileRequiredException()
    const startTime = Date.now()
    this.logger.log(`Starting vocabulary image upload for file: ${file.originalname}`)

    if (!this.isImageFile(file.mimetype)) throw new UploadFileTypeInvalidException()
    const resizedBuffer = await this.resizeImage(file)
    if (!resizedBuffer?.length) throw new UploadFileRequiredException()

    await this.replaceOld(oldImageUrl, 'vocabulary/images', 'image')
    try {
      const stored = await this.store(file, {
        folder: 'vocabulary/images',
        resourceType: 'image',
        timeoutMs: 60000,
        resize: false,
        buffer: resizedBuffer
      })
      this.logger.log(
        `Image upload completed for ${file.originalname} in ${Date.now() - startTime}ms`
      )
      return stored.url
    } catch (error) {
      this.logger.error(`Image upload failed for ${file.originalname}: ${error.message}`)
      throw storageError(error)
    }
  }

  async uploadVocabularyAudio(
    file: Express.Multer.File | undefined,
    oldAudioUrl?: string
  ): Promise<string> {
    if (!file?.buffer?.length) throw new UploadFileRequiredException()
    const startTime = Date.now()
    this.logger.log(`Starting vocabulary audio upload for file: ${file.originalname}`)

    if (!this.isAudioFile(file.mimetype)) throw new UploadFileTypeInvalidException()

    await this.replaceOld(oldAudioUrl, 'vocabulary/audio', 'audio')
    try {
      const stored = await this.store(file, {
        folder: 'vocabulary/audio',
        resourceType: 'video', // Cloudinary treats audio as video
        timeoutMs: 120000, // Longer timeout for audio files
        resize: false
      })
      this.logger.log(
        `Audio upload completed for ${file.originalname} in ${Date.now() - startTime}ms`
      )
      return stored.url
    } catch (error) {
      this.logger.error(`Audio upload failed for ${file.originalname}: ${error.message}`)
      throw storageError(error)
    }
  }

  // folder: kept for callers; the URL says where the file is
  async deleteFile(url: string, folder: string): Promise<void> {
    void folder
    return this.fileStorage.delete(url)
  }

  // The storage id inside a stored file's URL (null when it is not one of ours)
  publicIdFromUrl(url: string): string | null {
    return this.fileStorage.publicIdFromUrl(url)
  }

  async uploadVocabularyFiles(
    imageFile?: Express.Multer.File,
    audioFile?: Express.Multer.File,
    oldImageUrl?: string,
    oldAudioUrl?: string
  ): Promise<{ imageUrl?: string; audioUrl?: string }> {
    // none is fine here: vocabulary update calls this with or without files
    const results: { imageUrl?: string; audioUrl?: string } = {}
    if (imageFile) {
      results.imageUrl = await this.uploadVocabularyImage(imageFile, oldImageUrl)
    }
    if (audioFile) {
      results.audioUrl = await this.uploadVocabularyAudio(audioFile, oldAudioUrl)
    }
    return results
  }

  /**
   * Generate pre-signed upload URL for direct client upload to Cloudinary
   */
  async generateUploadUrl(data: GenerateUploadUrlBody) {
    const { fileName, fileType, folderName, mimeType, fileSize } = data

    const rule = UPLOAD_TYPES[fileType]
    if (!rule.accepts(mimeType)) throw new UploadFileTypeInvalidException()
    if (fileSize > rule.maxBytes) throw new UploadFileTooLargeException()

    // Generate unique public ID
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 8)
    const fileNameWithoutExt = fileName.replace(/\.[^/.]+$/, '')
    const publicId = `${folderName}/${fileNameWithoutExt}_${timestamp}_${randomString}`

    // Determine resource type for Cloudinary
    let resourceType: StoredResourceType = 'raw'
    if (fileType === 'image') resourceType = 'image'
    else if (fileType === 'video' || fileType === 'audio') resourceType = 'video'

    // The signature is computed but, as before, not returned (recorded in the
    // tracker: a direct upload cannot use this answer yet)
    let presigned: { uploadUrl: string; fileUrl: string }
    try {
      presigned = this.fileStorage.presign({
        publicId,
        folder: folderName,
        resourceType,
        image: fileType === 'image',
        timestamp
      })
    } catch (error) {
      // the local driver cannot presign
      if (error instanceof ServiceUnavailableException)
        throw new UploadPresignUnavailableException()
      this.logger.error(`Presign failed: ${error.message}`)
      throw new UploadStorageException()
    }
    const { uploadUrl, fileUrl } = presigned

    // Set expiration time (15 minutes from now)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

    return {
      uploadUrl,
      fileUrl,
      publicId,
      expiresAt
    }
  }
}
