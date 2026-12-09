import { ResponseMessage, msg } from '@/i18n/response-message'
import { TestMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { ActiveRolePermissions } from '@/common/decorators/active-role-permissions.decorator'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { RoleName } from '@/common/constants/role.constant'
import {
  GetTestByIdParamsDTO,
  GetTestByLessonParamsDTO,
  GetLessonReviewParamsDTO,
  GetRandomQuestionsQueryDTO,
  GetTestListQueryDTO,
  TestListResDTO,
  CreateTestWithMeaningsBodyDTO,
  UpdateTestWithMeaningsBodyDTO,
  DeleteManyTestsBodyDTO,
  AddTestSetsToTestBodyDTO,
  RemoveTestSetsFromTestBodyDTO,
  TestRowResDTO,
  PlacementQuestionsResDTO,
  RandomQuestionsResDTO,
  LessonReviewQuestionsResDTO,
  TestFullResDTO,
  TestFullUserResDTO,
  TestBulkDeleteResDTO,
  TestSetsAddedResDTO,
  TestSetsRemovedResDTO,
  AutoAddFreeTestSetsResDTO
} from './dto/test.zod-dto'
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
import { TestService } from './test.service'

@Controller('test')
export class TestController {
  constructor(private readonly testService: TestService) {}

  @Post('with-meanings')
  @ResponseMessage(M.CREATE_SUCCESS)
  @ZodSerializerDto(TestRowResDTO)
  async createTestWithMeanings(
    @Body() body: CreateTestWithMeaningsBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.testService.createTestWithMeanings(body, userId)
  }

  @Get()
  @ZodSerializerDto(TestListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(
    @Query() query: GetTestListQueryDTO,
    @I18nLang() lang: string,
    @ActiveRolePermissions('name') roleName: string
  ) {
    // Nếu là admin thì lấy tất cả translations (không filter theo language)
    const isAdmin = roleName === RoleName.Admin
    return this.testService.findAll(query, isAdmin ? undefined : lang)
  }

  @Get(':id/placement-questions')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.PLACEMENT_QUESTIONS_SUCCESS)
  @ZodSerializerDto(PlacementQuestionsResDTO)
  async getPlacementQuestions(
    @Param() params: GetTestByIdParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.testService.getRandomQuestionsForPlacementTest(params.id, userId, lang)
  }

  @Get(':id/random-questions')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(RandomQuestionsResDTO)
  async getRandomQuestionsByLevel(
    @Param() params: GetTestByIdParamsDTO,
    @Query() query: GetRandomQuestionsQueryDTO,
    @I18nLang() lang: string
  ) {
    const data = await this.testService.getRandomQuestionsByLevel(
      params.id,
      query.levelN,
      query.count,
      lang
    )
    return {
      message: msg(M.LEVEL_QUESTIONS_SUCCESS, {
        count: data.count,
        level: data.levelN
      }),
      data
    }
  }

  @Get('lesson-review/:testId/questions')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(LessonReviewQuestionsResDTO)
  async generateLessonReviewTest(
    @Param() params: GetLessonReviewParamsDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.testService.generateLessonReviewTest(params.testId, userId, lang)
  }

  @Get(':id/full')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(TestFullResDTO)
  async findFull(@Param() params: GetTestByIdParamsDTO, @I18nLang() lang: string) {
    return this.testService.findFullById(params.id, lang)
  }

  @Get(':id/full-user')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(TestFullUserResDTO)
  async findFullUser(@Param() params: GetTestByIdParamsDTO, @I18nLang() lang: string) {
    return this.testService.findFullByIdForUser(params.id, lang)
  }

  @Get(':id')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(TestRowResDTO)
  async findOne(@Param() params: GetTestByIdParamsDTO, @I18nLang() lang: string) {
    return this.testService.findOne(params.id, lang)
  }

  @Put(':id/with-meanings')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(TestRowResDTO)
  async updateTestWithMeanings(
    @Param() params: GetTestByIdParamsDTO,
    @Body() body: UpdateTestWithMeaningsBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.testService.updateTestWithMeanings(params.id, body, userId)
  }

  @Delete('bulk')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(TestBulkDeleteResDTO)
  async deleteManyTests(
    @Body() body: DeleteManyTestsBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    const data = await this.testService.deleteManyTests(body, userId)
    return {
      message: msg(M.DELETE_MANY_SUCCESS, {
        deleted: data.deletedCount,
        requested: data.requestedCount
      }),
      data
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_SUCCESS)
  @ZodSerializerDto(TestRowResDTO)
  async deleteTest(
    @Param() params: GetTestByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.testService.deleteTest(params.id, userId)
  }

  @Post('lesson/:lessonId/testSets')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.ADD_TESTSETS_SUCCESS)
  @ZodSerializerDto(TestSetsAddedResDTO)
  async addTestSetsToLessonReviewTest(
    @Param() params: GetTestByLessonParamsDTO,
    @Body() body: AddTestSetsToTestBodyDTO
  ) {
    return this.testService.addTestSetsToLessonReviewTest(params.lessonId, body)
  }

  @Post(':id/testSets')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.ADD_TESTSETS_SUCCESS)
  @ZodSerializerDto(TestSetsAddedResDTO)
  async addTestSetsToTest(
    @Param() params: GetTestByIdParamsDTO,
    @Body() body: AddTestSetsToTestBodyDTO
  ) {
    return this.testService.addTestSetsToTest(params.id, body)
  }

  @Delete(':id/testSets')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.REMOVE_TESTSETS_SUCCESS)
  @ZodSerializerDto(TestSetsRemovedResDTO)
  async removeTestSetsFromTest(
    @Param() params: GetTestByIdParamsDTO,
    @Body() body: RemoveTestSetsFromTestBodyDTO
  ) {
    return this.testService.removeTestSetsFromTest(params.id, body)
  }

  @Post('auto-add-free-testsets')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(AutoAddFreeTestSetsResDTO)
  async autoAddFreeTestSets() {
    const { outcome, data } = await this.testService.autoAddFreeTestSets()
    const message =
      outcome === 'no-placement'
        ? msg(M.AUTO_ADD_NO_PLACEMENT)
        : outcome === 'no-free-testsets'
          ? msg(M.AUTO_ADD_NO_FREE_TESTSETS)
          : msg(M.AUTO_ADD_SUCCESS, {
              added: data.totalTestSetsAdded,
              tests: data.totalTests
            })
    return { message, data }
  }
}
