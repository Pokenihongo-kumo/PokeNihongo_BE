import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { FeatureKey } from '@/common/constants/subscription.constant'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { ENTITY_MESSAGE, GeminiMessage } from '@/i18n/message-keys'
import { ResponseMessage } from '@/i18n/response-message'
import { UserSubscriptionService } from '@/modules/user-subscription/user-subscription.service'
import {
  Body,
  Controller,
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
import { AnyFilesInterceptor, FileInterceptor } from '@nestjs/platform-express'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  PronunciationAudioInvalidException,
  PronunciationAudioRequiredException,
  RecommendationsPremiumRequiredException
} from './dto/gemini.error'
import {
  ListSavedRecommendationsQueryDTO,
  RecommendationIdParamsDTO,
  RecommendationsBodyDTO,
  RecommendationsResDTO,
  SavedRecommendationsResDTO,
  UpdateRecommendationStatusBodyDTO,
  UpdateRecommendationStatusResDTO
} from './dto/gemini.zod-dto'
import {
  PRONUNCIATION_AUDIO_MAX_BYTES,
  PRONUNCIATION_AUDIO_MIME_TYPES,
  PronunciationAssessmentBodyDTO,
  PronunciationAssessmentResDTO
} from './dto/pronunciation-assessment.dto'
import { GeminiService } from './gemini.service'

// Errors are typed exceptions (dto/gemini.error.ts), translated by
// ApiExceptionFilter. The recommendation routes are POST (multipart, as the
// app sends them) but only read: 200.
@Controller('gemini')
export class GeminiController {
  constructor(
    private readonly geminiService: GeminiService,
    private readonly userSubscriptionService: UserSubscriptionService
  ) {}

  @Post('recommendations')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AnyFilesInterceptor())
  @ResponseMessage(GeminiMessage.RECOMMENDATIONS_SUCCESS)
  @ZodSerializerDto(RecommendationsResDTO)
  getPersonalizedRecommendations(
    @ActiveUser('userId') userId: number,
    @Body() body: RecommendationsBodyDTO,
    @I18nLang() lang: string
  ) {
    return this.geminiService.getRecommendationList(userId, body.limit, 'all', lang)
  }

  // Vocabulary/Grammar/Kanji, creating SRS reviews; needs the feature
  // (the mobile app calls it in the background after an Ultra purchase)
  @Post('recommendations/srs')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AnyFilesInterceptor())
  @ResponseMessage(GeminiMessage.RECOMMENDATIONS_SUCCESS)
  @ZodSerializerDto(RecommendationsResDTO)
  async getSrsRecommendations(
    @ActiveUser('userId') userId: number,
    @Body() body: RecommendationsBodyDTO,
    @I18nLang() lang: string
  ) {
    const allowed = await this.userSubscriptionService.getHasByfeatureKeyAndUserId(
      FeatureKey.PERSONALIZED_RECOMMENDATIONS,
      userId
    )
    if (!allowed) throw new RecommendationsPremiumRequiredException()
    return this.geminiService.getRecommendationList(userId, body.limit, 'srs', lang)
  }

  // Tests/exercises answered wrong, creating SRS reviews
  @Post('recommendations/skills')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AnyFilesInterceptor())
  @ResponseMessage(GeminiMessage.RECOMMENDATIONS_SUCCESS)
  @ZodSerializerDto(RecommendationsResDTO)
  getSkillRecommendations(
    @ActiveUser('userId') userId: number,
    @Body() body: RecommendationsBodyDTO,
    @I18nLang() lang: string
  ) {
    return this.geminiService.getRecommendationList(userId, body.limit, 'skills', lang)
  }

  // The mobile app: returns the model's JSON as is (Overall, TranscribedText,
  // MatchScore, Syllables)
  @Post('pronunciation-assessment')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('audio', {
      limits: { fileSize: PRONUNCIATION_AUDIO_MAX_BYTES },
      fileFilter: (_req, file, callback) =>
        PRONUNCIATION_AUDIO_MIME_TYPES.includes(file.mimetype)
          ? callback(null, true)
          : callback(new PronunciationAudioInvalidException(), false)
    })
  )
  @ResponseMessage(GeminiMessage.PRONUNCIATION_SUCCESS)
  @ZodSerializerDto(PronunciationAssessmentResDTO)
  assessPronunciation(
    @Body() body: PronunciationAssessmentBodyDTO,
    @UploadedFile() audio?: Express.Multer.File
  ) {
    if (!audio) throw new PronunciationAudioRequiredException()
    return this.geminiService.assessPronunciation(audio, body.referenceText)
  }

  @Get('recommendations/saved')
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  @ZodSerializerDto(SavedRecommendationsResDTO)
  listSaved(
    @ActiveUser('userId') userId: number,
    @Query() query: ListSavedRecommendationsQueryDTO,
    @I18nLang() lang: string
  ) {
    return this.geminiService.listSavedRecommendations(
      userId,
      query.status,
      query.limit,
      lang
    )
  }

  @Get('recommendations/my')
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  @ZodSerializerDto(SavedRecommendationsResDTO)
  listMyRecommendations(@ActiveUser('userId') userId: number, @I18nLang() lang: string) {
    return this.geminiService.listMyRecommendations(userId, 50, lang)
  }

  @Put('recommendations/:id/status')
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  @ZodSerializerDto(UpdateRecommendationStatusResDTO)
  updateRecStatus(
    @ActiveUser('userId') userId: number,
    @Param() { id }: RecommendationIdParamsDTO,
    @Body() body: UpdateRecommendationStatusBodyDTO
  ) {
    return this.geminiService.updateRecommendationStatus(userId, id, body.status)
  }
}
