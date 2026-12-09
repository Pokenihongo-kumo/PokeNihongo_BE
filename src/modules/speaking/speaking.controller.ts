import { SPEAKING_MESSAGE } from './dto/speaking.error'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import {
  CreateUserSpeakingAttemptDTO,
  GetUserSpeakingAttemptByIdParamsDTO,
  GetUserSpeakingAttemptListQueryDTO,
  UpdateUserSpeakingAttemptDTO,
  UserSpeakingAttemptResDTO,
  UserSpeakingAttemptListResDTO,
  EvaluateSpeakingRequestDTO,
  EvaluateSpeakingResponseDTO,
  SpeakingStatisticsResDTO
} from './dto/speaking.zod-dto'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ZodSerializerDto } from 'nestjs-zod'
import { SpeakingService } from './speaking.service'
import { BadRequestException } from '@nestjs/common'

// Multer config cho audio file upload
const audioFileFilter = (
  req: any,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void
) => {
  const allowedMimeTypes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/wave',
    'audio/x-wav',
    'audio/m4a',
    'audio/x-m4a',
    'audio/ogg',
    'audio/aac',
    'audio/flac',
    'audio/webm',
    'audio/mp4'
  ]

  if (!file.mimetype || !allowedMimeTypes.includes(file.mimetype)) {
    return callback(
      new BadRequestException(
        'Chỉ chấp nhận file audio (mp3, wav, m4a, ogg, aac, flac, webm)'
      ),
      false
    )
  }
  callback(null, true)
}

const audioUploadOptions = {
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: audioFileFilter
}

@Controller('speaking')
export class SpeakingController {
  constructor(private readonly speakingService: SpeakingService) {}

  @Post()
  @ZodSerializerDto(UserSpeakingAttemptResDTO)
  async createUserSpeakingAttempt(
    @Body() body: CreateUserSpeakingAttemptDTO,
    @ActiveUser('userId') userId: number
  ) {
    return {
      message: SPEAKING_MESSAGE.CREATE_SUCCESS,
      data: await this.speakingService.createUserSpeakingAttempt(body, userId)
    }
  }

  @Get()
  @ZodSerializerDto(UserSpeakingAttemptListResDTO)
  async getUserSpeakingAttempts(
    @Query() query: GetUserSpeakingAttemptListQueryDTO,
    @I18nLang() lang: string
  ) {
    return {
      message: SPEAKING_MESSAGE.GET_LIST_SUCCESS,
      data: await this.speakingService.getUserSpeakingAttempts(query)
    }
  }

  @Get('my-attempts')
  @ZodSerializerDto(UserSpeakingAttemptListResDTO)
  async getMySpeakingAttempts(@ActiveUser('userId') userId: number) {
    return {
      message: SPEAKING_MESSAGE.GET_LIST_SUCCESS,
      data: await this.speakingService.getUserSpeakingAttemptsByUserId(userId)
    }
  }

  @Get('statistics')
  @ZodSerializerDto(SpeakingStatisticsResDTO)
  async getSpeakingStatistics(@ActiveUser('userId') userId: number) {
    return {
      message: SPEAKING_MESSAGE.GET_STATS_SUCCESS,
      data: await this.speakingService.getSpeakingStatistics(userId)
    }
  }

  @Get(':id')
  @ZodSerializerDto(UserSpeakingAttemptResDTO)
  async getUserSpeakingAttemptById(@Param('id') id: string, @I18nLang() lang: string) {
    return {
      message: SPEAKING_MESSAGE.GET_SUCCESS,
      data: await this.speakingService.getUserSpeakingAttemptById(Number(id))
    }
  }

  @Put(':id')
  @ZodSerializerDto(UserSpeakingAttemptResDTO)
  async updateUserSpeakingAttempt(
    @Param('id') id: string,
    @Body() body: UpdateUserSpeakingAttemptDTO
  ) {
    return {
      message: SPEAKING_MESSAGE.UPDATE_SUCCESS,
      data: await this.speakingService.updateUserSpeakingAttempt(Number(id), body)
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserSpeakingAttemptResDTO)
  async deleteUserSpeakingAttempt(@Param('id') id: string) {
    return {
      message: SPEAKING_MESSAGE.DELETE_SUCCESS,
      data: await this.speakingService.deleteUserSpeakingAttempt(Number(id))
    }
  }

  @Post('evaluate')
  @UseInterceptors(FileInterceptor('audio', audioUploadOptions))
  @ZodSerializerDto(EvaluateSpeakingResponseDTO)
  async evaluateSpeaking(
    @UploadedFile() audioFile: Express.Multer.File,
    @Body() body: EvaluateSpeakingRequestDTO,
    @ActiveUser('userId') userId: number
  ) {
    return {
      message: SPEAKING_MESSAGE.EVALUATE_SUCCESS,
      data: await this.speakingService.evaluateSpeaking(body, userId, audioFile)
    }
  }
}
