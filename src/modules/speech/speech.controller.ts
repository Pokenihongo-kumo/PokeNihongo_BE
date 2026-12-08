import {
  Controller,
  Post,
  Get,
  UploadedFile,
  UseInterceptors,
  Body,
  Logger,
  UseGuards,
  Inject
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody
} from '@nestjs/swagger'
import { Redis } from 'ioredis'
import { createHash } from 'crypto'
import { SpeechToTextService, SpeechToTextOptions } from './speech-to-text.service'
import { TextToSpeechService } from './text-to-speech.service'
import {
  SpeechToTextMultipartDTO,
  SpeechToTextApiResponseDTO,
  SupportedLanguagesApiResponseDTO,
  JapaneseVoicesApiResponseDTO,
  PreviewVoiceApiResponseDTO
} from './dto/speech.dto'
import {
  JapaneseVoicesResDTO,
  PreviewVoiceBodyDTO,
  PreviewVoiceResDTO,
  SpeechToTextBodyDTO,
  SpeechToTextResDTO,
  SupportedLanguagesResDTO
} from './dto/speech.zod-dto'
import {
  SpeechAudioInvalidException,
  SpeechAudioRequiredException,
  SpeechNoResultException,
  SpeechProviderException,
  SpeechRecognitionError
} from './dto/speech.error'
import { ZodSerializerDto } from 'nestjs-zod'
import { ResponseMessage } from '@/i18n/response-message'
import { SpeechMessage } from '@/i18n/message-keys'
import { SPEECH_CONFIG } from './config/speech.config'
import { AuthenticationGuard } from '@/common/guards/authentication.guard'

@Controller('speech')
@UseGuards(AuthenticationGuard)
@ApiBearerAuth()
export class SpeechController {
  private readonly logger = new Logger(SpeechController.name)
  private readonly CACHE_PREFIX = 'voice_preview:'
  // TTL: 5 phút (300 giây) - cache ngắn hạn để tránh gọi API lặp lại trong thời gian ngắn
  // Có thể điều chỉnh: 5 phút = 5*60, 1 giờ = 60*60, 1 ngày = 24*60*60
  private readonly CACHE_TTL = 5 * 60 // 5 minutes in seconds (300 seconds)

  constructor(
    private readonly speechToTextService: SpeechToTextService,
    private readonly textToSpeechService: TextToSpeechService,
    @Inject('REDIS_CLIENT') private readonly redisClient: Redis
  ) {}

  @Post('to-text')
  @UseInterceptors(FileInterceptor('audio'))
  @ApiOperation({
    summary: 'Chuyển đổi âm thanh thành văn bản bằng Google Speech-to-Text'
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: SpeechToTextMultipartDTO })
  @ApiResponse({
    status: 200,
    description: 'Chuyển đổi thành công',
    type: SpeechToTextApiResponseDTO
  })
  @ZodSerializerDto(SpeechToTextResDTO)
  @ResponseMessage(SpeechMessage.TO_TEXT_SUCCESS)
  async convertToText(
    @UploadedFile() audioFile: Express.Multer.File | undefined,
    @Body() options: SpeechToTextBodyDTO
  ) {
    if (!audioFile) throw new SpeechAudioRequiredException()
    const encoding = options.encoding || SPEECH_CONFIG.DEFAULT_ENCODING
    if (!this.speechToTextService.validateAudioFormat(audioFile.buffer, encoding)) {
      throw new SpeechAudioInvalidException()
    }
    try {
      return await this.speechToTextService.convertAudioToText(audioFile.buffer, options)
    } catch (error) {
      this.logger.error('Speech-to-Text conversion failed', error)
      if (error instanceof SpeechRecognitionError && error.reason === 'no-result') {
        throw new SpeechNoResultException()
      }
      throw new SpeechProviderException()
    }
  }

  @Post('supported-languages')
  @ApiOperation({ summary: 'Lấy danh sách ngôn ngữ được hỗ trợ' })
  @ApiResponse({
    status: 200,
    description: 'Lấy danh sách ngôn ngữ thành công',
    type: SupportedLanguagesApiResponseDTO
  })
  @ZodSerializerDto(SupportedLanguagesResDTO)
  @ResponseMessage(SpeechMessage.LANGUAGES_SUCCESS)
  async getSupportedLanguages() {
    return { languages: await this.speechToTextService.getSupportedLanguages() }
  }

  @Get('voices/ja-JP')
  @ApiOperation({ summary: 'Lấy danh sách các voice models tiếng Nhật' })
  @ApiResponse({
    status: 200,
    description: 'Lấy danh sách voice models tiếng Nhật thành công',
    type: JapaneseVoicesApiResponseDTO
  })
  @ZodSerializerDto(JapaneseVoicesResDTO)
  @ResponseMessage(SpeechMessage.VOICES_SUCCESS)
  async getJapaneseVoices() {
    try {
      const voices = await this.textToSpeechService.getJapaneseVoices()
      return { voices, total: voices.length }
    } catch (error) {
      this.logger.error('Failed to get Japanese voices', error)
      throw new SpeechProviderException()
    }
  }

  @Post('preview-voice')
  @ApiOperation({ summary: 'Nghe thử voice model với text mẫu' })
  @ApiResponse({
    status: 200,
    description: 'Tạo audio preview thành công',
    type: PreviewVoiceApiResponseDTO
  })
  @ZodSerializerDto(PreviewVoiceResDTO)
  @ResponseMessage(SpeechMessage.PREVIEW_SUCCESS)
  async previewVoice(@Body() body: PreviewVoiceBodyDTO) {
    const sampleText = body.sampleText || 'こんにちは。今日はいい天気ですね。'
    const voiceName = body.voiceName || 'ja-JP-Wavenet-A'
    // Cached per voice and text for CACHE_TTL: repeated previews skip the provider
    const textHash = createHash('md5').update(sampleText).digest('hex').substring(0, 8)
    const cacheKey = `${this.CACHE_PREFIX}${voiceName}:${textHash}`
    try {
      const cachedAudio = await this.redisClient.get(cacheKey)
      if (cachedAudio) return { audio: cachedAudio, audioFormat: 'ogg' }
    } catch (cacheError) {
      this.logger.warn(
        `Cache read error (continuing with the provider): ${cacheError.message}`
      )
    }

    let audioBase64: string
    try {
      const result = await this.textToSpeechService.convertTextToSpeech(sampleText, {
        languageCode: 'ja-JP',
        voiceName,
        audioEncoding: 'OGG_OPUS',
        speakingRate: 1.0,
        pitch: 0.0
      })
      if (!result?.audioContent) throw new Error('no audio content')
      audioBase64 = result.audioContent.toString('base64')
    } catch (error) {
      this.logger.error('Failed to preview voice', error)
      throw new SpeechProviderException()
    }

    try {
      await this.redisClient.setex(cacheKey, this.CACHE_TTL, audioBase64)
    } catch (cacheError) {
      this.logger.warn(`Cache write error (non-critical): ${cacheError.message}`)
    }
    return { audio: audioBase64, audioFormat: 'ogg' }
  }
}
