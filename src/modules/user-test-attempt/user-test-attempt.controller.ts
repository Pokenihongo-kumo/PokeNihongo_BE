import { MessageKey, ResponseMessage, msg } from '@/i18n/response-message'
import { UserTestAttemptMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  CreateUserTestAttemptBodyDTO,
  CreateUserTestAttemptParamsDTO,
  GetUserTestAttemptByIdParamsDTO,
  PlacementResultResDTO,
  TestCheckCompletionResDTO,
  TestQuestionsResDTO,
  TestReviewResDTO,
  TestSubmitCompletionResDTO,
  GetUserTestAttemptListQueryDTO,
  UpdateUserTestAttemptBodyDTO,
  UserTestAttemptListResDTO,
  UserTestAttemptResDTO,
  CheckTestCompletionBodyDTO,
  UserTestAttemptTestParamsDTO
} from '@/modules/user-test-attempt/dto/user-test-attempt.zod-dto'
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
  Query
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  TestCompletionOutcome,
  UserTestAttemptService
} from './user-test-attempt.service'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

const COMPLETION_MESSAGE: Record<TestCompletionOutcome, MessageKey> = {
  'not-enough-answers': M.NOT_ENOUGH_ANSWERS,
  'no-answer': M.SUBMITTED_NO_ANSWER,
  incomplete: M.SUBMITTED_INCOMPLETE,
  'all-correct': M.TEST_COMPLETED_ALL_CORRECT,
  'some-wrong': M.TEST_COMPLETED_SOME_WRONG,
  'review-passed': M.LESSON_REVIEW_PASSED,
  'review-failed': M.LESSON_REVIEW_FAILED
}

@Controller('user-test-attempt')
export class UserTestAttemptController {
  constructor(private readonly userTestAttemptService: UserTestAttemptService) {}

  @Post(':testId')
  @ZodSerializerDto(UserTestAttemptResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async create(
    @Param() { testId }: CreateUserTestAttemptParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userTestAttemptService.create(userId, testId)
  }

  @Get()
  @ZodSerializerDto(UserTestAttemptListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserTestAttemptListQueryDTO) {
    return this.userTestAttemptService.findAll(query)
  }

  @Get(':id')
  @ZodSerializerDto(UserTestAttemptResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findOne(@Param() { id }: GetUserTestAttemptByIdParamsDTO) {
    return this.userTestAttemptService.findOne(id)
  }

  @Put(':id')
  @ZodSerializerDto(UserTestAttemptResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async update(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @Body() body: UpdateUserTestAttemptBodyDTO
  ) {
    return this.userTestAttemptService.update(id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserTestAttemptResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userTestAttemptService.remove(id, userId)
  }

  @Put(':id/submit-completion')
  @ZodSerializerDto(TestSubmitCompletionResDTO)
  async submitCompletion(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @Body() body: CheckTestCompletionBodyDTO
  ) {
    const { outcome, data } = await this.userTestAttemptService.submitTestCompletion(
      id,
      userId,
      body.time
    )
    return {
      message: msg(COMPLETION_MESSAGE[outcome]),
      data
    }
  }

  @Put(':id/placement-test/submit-completion')
  @ZodSerializerDto(PlacementResultResDTO)
  @ResponseMessage(M.PLACEMENT_DONE)
  async submitPlacementTestCompletion(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @Body() body: CheckTestCompletionBodyDTO
  ) {
    return this.userTestAttemptService.submitPlacementTestCompletion(
      id,
      userId,
      body.time
    )
  }

  @Get(':id/check-completion')
  @ZodSerializerDto(TestCheckCompletionResDTO)
  async checkCompletion(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    const { outcome, data } = await this.userTestAttemptService.checkTestCompletion(
      id,
      userId
    )
    return {
      message: msg(COMPLETION_MESSAGE[outcome]),
      data
    }
  }

  @Put(':id/abandon')
  @ZodSerializerDto(UserTestAttemptResDTO)
  @ResponseMessage(M.ABANDON_SUCCESS)
  async abandon(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @Body() body: CheckTestCompletionBodyDTO
  ) {
    return this.userTestAttemptService.abandon(id, userId, body.time)
  }

  @Get(':id/status')
  @ZodSerializerDto(UserTestAttemptResDTO)
  @ResponseMessage(M.GET_STATUS_SUCCESS)
  async getStatus(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userTestAttemptService.getStatus(id, userId)
  }

  @Get('/test/:id')
  @ZodSerializerDto(TestQuestionsResDTO)
  @ResponseMessage(M.QUESTIONS_SUCCESS)
  async getTestAttemptByTestId(
    @Param() { id }: UserTestAttemptTestParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() languageCode: string
  ) {
    return this.userTestAttemptService.getTestAttemptByTestId(id, userId, languageCode)
  }

  @Get('/test/:id/review')
  @ZodSerializerDto(TestReviewResDTO)
  async getTestAttemptReview(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() languageCode: string
  ) {
    const { completed, data } = await this.userTestAttemptService.getTestAttemptReview(
      id,
      userId,
      languageCode
    )
    return {
      message: msg(completed ? M.REVIEW_SUCCESS : M.REVIEW_NOT_COMPLETED),
      data
    }
  }

  // A lesson review draws its questions: the review follows the answer logs
  @Get('/lesson/test/:id/review')
  @ZodSerializerDto(TestReviewResDTO)
  async getLessonTestAttemptReview(
    @Param() { id }: GetUserTestAttemptByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() languageCode: string
  ) {
    const { completed, data } =
      await this.userTestAttemptService.getLessonTestAttemptReview(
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
