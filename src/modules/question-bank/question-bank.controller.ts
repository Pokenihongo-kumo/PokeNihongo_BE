import {
  QuestionBankListResDTO,
  QuestionBanksByIdsResDTO,
  QuestionBankRowResDTO,
  QuestionBankBulkDeleteResDTO
} from './dto/question-bank.zod-dto'
import { ResponseMessage, msg } from '@/i18n/response-message'
import { I18nService } from '@/i18n/i18n.service'
import { QuestionBankMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  UpdateQuestionBankWithMeaningsBodyDTO,
  CreateQuestionBankWithAnswersBodyDTO,
  GetQuestionBankByIdParamsDTO,
  GetQuestionBankListQueryDTO,
  GetQuestionBanksByIdsQueryDTO,
  QuestionBankResDTO,
  BulkDeleteQuestionBankBodyDTO
} from '@/modules/question-bank/dto/question-bank.zod-dto'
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
  Res
} from '@nestjs/common'
import { Response } from 'express'
import { ZodSerializerDto } from 'nestjs-zod'
import { QuestionBankService } from './question-bank.service'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

@Controller('question-bank')
export class QuestionBankController {
  constructor(
    private readonly questionBankService: QuestionBankService,
    private readonly i18nService: I18nService
  ) {}

  @Post('with-answers')
  async createWithAnswers(
    @Body() body: CreateQuestionBankWithAnswersBodyDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string,
    @Res() res: Response
  ) {
    // 201 all answers saved, 207 some, 400 none: the status is part of the result
    const data = await this.questionBankService.createWithAnswers(body, userId, lang)
    const [statusCode, key] =
      data.createdCount === 0
        ? [400, M.WITH_ANSWERS_NONE]
        : data.failedCount > 0
          ? [207, M.WITH_ANSWERS_PARTIAL]
          : [201, M.WITH_ANSWERS_CREATED]
    const message = this.i18nService.translate(key, lang, {
      created: data.createdCount,
      total: body.answers.length
    })
    // @Res(): sent as is, past TransformInterceptor
    res.status(statusCode).json({ statusCode, data, message })
  }

  @Get()
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(QuestionBankListResDTO)
  async findAll(@Query() query: GetQuestionBankListQueryDTO) {
    return this.questionBankService.findAll(query)
  }

  @Get('by-ids')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(QuestionBanksByIdsResDTO)
  async findByIds(
    @Query() query: GetQuestionBanksByIdsQueryDTO,
    @I18nLang() lang: string
  ) {
    return this.questionBankService.findByIds(query.questionIds, lang)
  }

  @Get(':id')
  @ZodSerializerDto(QuestionBankResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findOne(@Param() params: GetQuestionBankByIdParamsDTO) {
    return this.questionBankService.findOne(params.id)
  }

  @Put(':id')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(QuestionBankRowResDTO)
  async updateWithMeanings(
    @Param() params: GetQuestionBankByIdParamsDTO,
    @Body() body: UpdateQuestionBankWithMeaningsBodyDTO
  ) {
    return this.questionBankService.updateWithMeanings(params.id, body)
  }

  @Delete('bulk')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(QuestionBankBulkDeleteResDTO)
  async removeMany(@Body() body: BulkDeleteQuestionBankBodyDTO) {
    const data = await this.questionBankService.removeMany(body.ids)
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
  @ZodSerializerDto(QuestionBankResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(@Param() params: GetQuestionBankByIdParamsDTO) {
    return this.questionBankService.remove(params.id)
  }
}
