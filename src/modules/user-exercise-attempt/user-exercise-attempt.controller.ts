import { ResponseMessage, msg } from '@/i18n/response-message'
import { UserExerciseAttemptMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  CreateUserExerciseAttemptBodyDTO,
  CreateUserExerciseAttemptParamsDTO,
  GetUserExerciseAttemptByIdParamsDTO,
  GetUserExerciseAttemptListQueryDTO,
  UpdateUserExerciseAttemptBodyDTO,
  UserExerciseAttemptListResDTO,
  UserExerciseAttemptResDTO,
  LatestExerciseAttemptsByLessonResDTO,
  CheckExerciseCompletionBodyDTO,
  ExerciseCheckCompletionResDTO,
  ExerciseQuestionsResDTO,
  ExerciseReviewResDTO,
  ExerciseSubmitCompletionResDTO,
  UserExerciseAttemptLessonParamsDTO
} from '@/modules/user-exercise-attempt/dto/user-exercise-attempt.zod-dto'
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
  Query
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { UserExerciseAttemptService } from './user-exercise-attempt.service'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

const COMPLETION_MESSAGE = {
  'not-all-answered': M.NOT_ALL_ANSWERED,
  'no-answer': M.SUBMITTED_NO_ANSWER,
  incomplete: M.SUBMITTED_INCOMPLETE,
  'all-correct': M.ALL_CORRECT,
  'some-incorrect': M.SOME_INCORRECT
} as const

@Controller('user-exercise-attempt')
export class UserExerciseAttemptController {
  constructor(private readonly userExerciseAttemptService: UserExerciseAttemptService) {}

  @Post(':exerciseId')
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async create(
    @Param() { exerciseId }: CreateUserExerciseAttemptParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userExerciseAttemptService.create(userId, exerciseId)
  }

  @Get()
  @ZodSerializerDto(UserExerciseAttemptListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserExerciseAttemptListQueryDTO) {
    return this.userExerciseAttemptService.findAll(query)
  }

  @Get(':id')
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findOne(@Param() { id }: GetUserExerciseAttemptByIdParamsDTO) {
    return this.userExerciseAttemptService.findOne(id)
  }

  @Put(':id')
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async update(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @Body() body: UpdateUserExerciseAttemptBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userExerciseAttemptService.update(id, body, userId)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(@Param() { id }: GetUserExerciseAttemptByIdParamsDTO) {
    return this.userExerciseAttemptService.remove(id)
  }

  @Put(':id/submit-completion')
  @ZodSerializerDto(ExerciseSubmitCompletionResDTO)
  async submitCompletion(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @Body() body: CheckExerciseCompletionBodyDTO
  ) {
    const { outcome, data } =
      await this.userExerciseAttemptService.submitExerciseCompletion(
        id,
        userId,
        body.time
      )
    return {
      message: msg(COMPLETION_MESSAGE[outcome]),
      data
    }
  }

  @Get(':id/check-completion')
  @ZodSerializerDto(ExerciseCheckCompletionResDTO)
  async checkCompletion(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    const { outcome, data } =
      await this.userExerciseAttemptService.checkExerciseCompletion(id, userId)
    return {
      message: msg(COMPLETION_MESSAGE[outcome]),
      data
    }
  }

  @Get(':id/latest')
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.GET_STATUS_SUCCESS)
  async getLatestStatus(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userExerciseAttemptService.getLatestStatus(id, userId)
  }

  @Put(':id/abandon')
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.ABANDON_SUCCESS)
  async abandon(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @Body() body: CheckExerciseCompletionBodyDTO
  ) {
    return this.userExerciseAttemptService.abandon(id, userId, body.time)
  }

  @Get(':id/status')
  @ZodSerializerDto(UserExerciseAttemptResDTO)
  @ResponseMessage(M.GET_STATUS_SUCCESS)
  async getStatus(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userExerciseAttemptService.getStatus(id, userId)
  }

  @Get('latest/lesson/:lessonId')
  @ZodSerializerDto(LatestExerciseAttemptsByLessonResDTO)
  @ResponseMessage(M.LATEST_BY_LESSON_SUCCESS)
  async getLatestExerciseAttemptsByLesson(
    @Param() { lessonId }: UserExerciseAttemptLessonParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userExerciseAttemptService.getLatestExerciseAttemptsByLesson(
      userId,
      lessonId
    )
  }

  @Get('/exercise/:id')
  @ZodSerializerDto(ExerciseQuestionsResDTO)
  @ResponseMessage(M.QUESTIONS_SUCCESS)
  async getExerciseAttemptByExerciseId(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() languageCode: string
  ) {
    return this.userExerciseAttemptService.getExerciseAttemptByExerciseId(
      id,
      userId,
      languageCode
    )
  }

  @Get('/exercise/:id/review')
  @ZodSerializerDto(ExerciseReviewResDTO)
  async getExerciseAttemptReview(
    @Param() { id }: GetUserExerciseAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() languageCode: string
  ) {
    const { completed, data } =
      await this.userExerciseAttemptService.getExerciseAttemptReview(
        id,
        userId,
        languageCode
      )
    return {
      message: msg(completed ? M.REVIEW_SUCCESS : M.REVIEW_NOT_COMPLETED),
      data
    }
  }
}
