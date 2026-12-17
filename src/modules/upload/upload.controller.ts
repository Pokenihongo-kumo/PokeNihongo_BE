import { IsPublic } from '@/common/decorators/auth.decorator'
import { UploadMessage } from '@/i18n/message-keys'
import { ResponseMessage } from '@/i18n/response-message'
import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  CloudinaryAudioMulterConfig,
  CloudinaryFlexibleUploadConfig,
  CloudinaryImageMulterConfig,
  CloudinaryImageUploadConfig,
  CloudinaryMultiMulterConfig
} from './cloudinary/multer.config'
import {
  GenerateUploadUrlBodyDTO,
  GenerateUploadUrlResDTO,
  UploadedFileResDTO,
  UploadedVocabularyFilesResDTO,
  UploadFileBodyDTO,
  UploadImageBodyDTO,
  UploadVocabularyFilesBodyDTO
} from './dto/upload.zod-dto'
import { UploadFileRequiredException } from './dto/upload.error'
import { UploadFileInterceptor, UploadFilesInterceptor } from './upload.interceptor'
import { UploadService } from './upload.service'

// Errors are typed exceptions (dto/upload.error.ts), translated by
// ApiExceptionFilter; a file multer rejects is one of them too
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // Not used by the apps yet; needs STORAGE_DRIVER=cloudinary (503 otherwise)
  @Post('generate-upload-url')
  @IsPublic()
  @ResponseMessage(UploadMessage.UPLOAD_URL_SUCCESS)
  @ZodSerializerDto(GenerateUploadUrlResDTO)
  generateUploadUrl(@Body() body: GenerateUploadUrlBodyDTO) {
    return this.uploadService.generateUploadUrl(body)
  }

  @Post()
  @UseInterceptors(UploadFileInterceptor('file'))
  @ResponseMessage(UploadMessage.UPLOAD_SUCCESS)
  @ZodSerializerDto(UploadedFileResDTO)
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    return this.uploadService.uploadFile(file, 'uploads')
  }

  // The mobile app (avatar): reads data.url
  @Post('image')
  @UseInterceptors(UploadFileInterceptor('image', CloudinaryImageUploadConfig))
  @ResponseMessage(UploadMessage.UPLOAD_SUCCESS)
  @ZodSerializerDto(UploadedFileResDTO)
  uploadImage(
    @UploadedFile() image: Express.Multer.File,
    @Body() body: UploadImageBodyDTO
  ) {
    return this.uploadService.uploadFileByType(image, body.folderName, 'images')
  }

  // The web admin (pokemon image): reads data.url
  @Post('file')
  @IsPublic()
  @UseInterceptors(UploadFileInterceptor('file', CloudinaryFlexibleUploadConfig))
  @ResponseMessage(UploadMessage.UPLOAD_SUCCESS)
  @ZodSerializerDto(UploadedFileResDTO)
  uploadFileOfType(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: UploadFileBodyDTO
  ) {
    return this.uploadService.uploadOfType(file, body.folderName, body.type)
  }

  @Post('vocabulary/image')
  @UseInterceptors(UploadFileInterceptor('image', CloudinaryImageMulterConfig))
  @ResponseMessage(UploadMessage.UPLOAD_SUCCESS)
  @ZodSerializerDto(UploadedFileResDTO)
  async uploadVocabularyImage(@UploadedFile() image: Express.Multer.File) {
    const url = await this.uploadService.uploadVocabularyImage(image)
    return { url, publicId: this.uploadService.publicIdFromUrl(url) || undefined }
  }

  @Post('vocabulary/audio')
  @UseInterceptors(UploadFileInterceptor('audio', CloudinaryAudioMulterConfig))
  @ResponseMessage(UploadMessage.UPLOAD_SUCCESS)
  @ZodSerializerDto(UploadedFileResDTO)
  async uploadVocabularyAudio(@UploadedFile() audio: Express.Multer.File) {
    const url = await this.uploadService.uploadVocabularyAudio(audio)
    return { url, publicId: this.uploadService.publicIdFromUrl(url) || undefined }
  }

  // One image and/or one audio; each replaces the stored file named in the body
  @Post('vocabulary/files')
  @UseInterceptors(UploadFilesInterceptor('files', 2, CloudinaryMultiMulterConfig))
  @ResponseMessage(UploadMessage.FILES_UPLOAD_SUCCESS)
  @ZodSerializerDto(UploadedVocabularyFilesResDTO)
  uploadVocabularyFiles(
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @Body() body: UploadVocabularyFilesBodyDTO
  ) {
    const imageFile = files?.find((file) => file.mimetype.startsWith('image/'))
    const audioFile = files?.find((file) => file.mimetype.startsWith('audio/'))
    if (!imageFile && !audioFile) throw new UploadFileRequiredException()
    return this.uploadService.uploadVocabularyFiles(
      imageFile,
      audioFile,
      body.oldImageUrl,
      body.oldAudioUrl
    )
  }
}
