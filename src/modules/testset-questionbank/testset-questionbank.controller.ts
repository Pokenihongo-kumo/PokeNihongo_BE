import { ZodSerializerDto } from 'nestjs-zod'
import { ResponseMessage } from '@/i18n/response-message'
import { I18nService } from '@/i18n/i18n.service'
import { TestSetQuestionBankMessage as M } from '@/i18n/message-keys'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import {
  CreateTestSetQuestionBankBodyDTO,
  UpdateTestSetQuestionBankBodyDTO,
  CreateMultipleTestSetQuestionBankBodyDTO,
  GetTestSetQuestionBankByIdParamsDTO,
  GetTestSetQuestionBankByTestSetIdParamsDTO,
  UpdateQuestionOrderDTO,
  DeleteManyTestSetQuestionBankBodyDTO,
  TestSetQuestionBankResDTO,
  TestSetQuestionBankArrayResDTO,
  TestSetQuestionBankFullResDTO,
  TestSetQuestionBankFullWithAnswerResDTO,
  TestSetQuestionBankDeletedResDTO
} from './dto/testset-questionbank.zod-dto'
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
  Res
} from '@nestjs/common'
import { Response } from 'express'
import { TestSetQuestionBankService } from './testset-questionbank.service'

@Controller('testset-questionbank')
export class TestSetQuestionBankController {
  constructor(
    private readonly testSetQuestionBankService: TestSetQuestionBankService,
    private readonly i18nService: I18nService
  ) {}

  @Post()
  @ResponseMessage(M.CREATE_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankResDTO)
  async create(@Body() body: CreateTestSetQuestionBankBodyDTO) {
    return this.testSetQuestionBankService.create(body)
  }

  @Post('multiple')
  async createMultiple(
    @Body() body: CreateMultipleTestSetQuestionBankBodyDTO,
    @I18nLang() lang: string,
    @Res() res: Response
  ) {
    // 201 all linked, 207 some, 400 none: the status is part of the result
    const data = await this.testSetQuestionBankService.createMultiple(body, lang)
    const { total, success, failed } = data.summary
    const [statusCode, key] =
      success === 0
        ? [400, M.MULTIPLE_NONE_CREATED]
        : failed > 0
          ? [207, M.MULTIPLE_PARTIAL]
          : [201, M.MULTIPLE_CREATED]
    const message = this.i18nService.translate(key, lang, {
      created: success,
      total,
      failed
    })
    // @Res(): sent as is, past TransformInterceptor
    res.status(statusCode).json({ statusCode, data, message })
  }

  @Get(':id')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankResDTO)
  async findById(@Param() params: GetTestSetQuestionBankByIdParamsDTO) {
    return this.testSetQuestionBankService.findById(params.id)
  }

  @Get('testset/:testSetId')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankArrayResDTO)
  async findByTestSetId(@Param() params: GetTestSetQuestionBankByTestSetIdParamsDTO) {
    return this.testSetQuestionBankService.findByTestSetId(params.testSetId)
  }

  @Get('testset/:testSetId/full')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankFullResDTO)
  async findFullByTestSetId(
    @Param() params: GetTestSetQuestionBankByTestSetIdParamsDTO,
    @I18nLang() lang: string
  ) {
    return this.testSetQuestionBankService.getFullByTestSetId(params.testSetId, lang)
  }

  @Get('testset/:testSetId/full-with-answer')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankFullWithAnswerResDTO)
  async findFullWithAnswerByTestSetId(
    @Param() params: GetTestSetQuestionBankByTestSetIdParamsDTO,
    @I18nLang() lang: string
  ) {
    return this.testSetQuestionBankService.getFullWithAnswerByTestSetId(
      params.testSetId,
      lang
    )
  }

  @Delete('delete-many')
  @ResponseMessage(M.DELETE_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankDeletedResDTO)
  async deleteMany(@Body() body: DeleteManyTestSetQuestionBankBodyDTO) {
    return this.testSetQuestionBankService.deleteMany(body)
  }

  @Put(':id')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankResDTO)
  async update(
    @Param() params: GetTestSetQuestionBankByIdParamsDTO,
    @Body() body: UpdateTestSetQuestionBankBodyDTO
  ) {
    return this.testSetQuestionBankService.update(params.id, body)
  }

  @Put(':id/question-order')
  @ResponseMessage(M.UPDATE_QUESTION_ORDER_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankResDTO)
  async updateQuestionOrder(
    @Param() params: GetTestSetQuestionBankByIdParamsDTO,
    @Body() body: UpdateQuestionOrderDTO
  ) {
    return this.testSetQuestionBankService.updateQuestionOrder(
      params.id,
      body.questionOrder
    )
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_SUCCESS)
  async delete(@Param() params: GetTestSetQuestionBankByIdParamsDTO) {
    await this.testSetQuestionBankService.delete(params.id)
  }

  @Delete('testset/:testSetId')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_BY_TESTSET_SUCCESS)
  @ZodSerializerDto(TestSetQuestionBankDeletedResDTO)
  async deleteByTestSetId(@Param() params: GetTestSetQuestionBankByTestSetIdParamsDTO) {
    return this.testSetQuestionBankService.deleteByTestSetId(params.testSetId)
  }
}
