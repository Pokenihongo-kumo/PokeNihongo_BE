import { ResponseMessage } from '@/i18n/response-message'
import { I18nService } from '@/i18n/i18n.service'
import { AnswerMessage } from '@/i18n/message-keys'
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
import { AuthenticationGuard } from '@/common/guards/authentication.guard'
import { UseGuards } from '@nestjs/common'
import { AnswerService } from './answer.service'
import {
  CreateAnswerBodyDTO,
  CreateMultipleAnswersBodyDTO,
  UpdateAnswerBodyDTO,
  GetAnswerByIdParamsDTO,
  GetAnswerListQueryDTO,
  AnswerResponseDTO,
  AnswerListResDTO,
  CreateMultipleAnswersResponseDTO
} from './dto/answer.zod-dto'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

// 400 nothing saved, 207 some failed, 200 with updates, 201 created only
function summaryOf({
  created,
  updated,
  failed
}: {
  created: number
  updated: number
  failed: number
}): { statusCode: number; key: string } {
  if (created + updated === 0) {
    return { statusCode: 400, key: AnswerMessage.MULTIPLE_NONE_SAVED }
  }
  if (failed > 0) {
    const key =
      created > 0 && updated > 0
        ? AnswerMessage.MULTIPLE_CREATED_UPDATED_FAILED
        : created > 0
          ? AnswerMessage.MULTIPLE_CREATED_FAILED
          : AnswerMessage.MULTIPLE_UPDATED_FAILED
    return { statusCode: 207, key }
  }
  if (updated > 0) return { statusCode: 200, key: AnswerMessage.MULTIPLE_CREATED_UPDATED }
  return { statusCode: 201, key: AnswerMessage.MULTIPLE_CREATED }
}

@Controller('answers')
@UseGuards(AuthenticationGuard)
export class AnswerController {
  constructor(
    private readonly answerService: AnswerService,
    private readonly i18nService: I18nService
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ZodSerializerDto(AnswerResponseDTO)
  @ResponseMessage(AnswerMessage.CREATE_SUCCESS)
  async createAnswer(@Body() body: CreateAnswerBodyDTO) {
    return this.answerService.createAnswer(body)
  }

  @Post('multiple')
  @ZodSerializerDto(CreateMultipleAnswersResponseDTO)
  async createMultipleAnswers(
    @Body() body: CreateMultipleAnswersBodyDTO,
    @Res() res: Response,
    @I18nLang() lang: string
  ) {
    const data = await this.answerService.createMultiple(body, lang)
    const { statusCode, key } = summaryOf(data.summary)
    const { created, updated, failed } = data.summary
    const message = this.i18nService.translate(key, lang, { created, updated, failed })
    // @Res(): sent as is, past TransformInterceptor
    return res.status(statusCode).json({ statusCode, data, message }) as any
  }

  @Get()
  @ZodSerializerDto(AnswerListResDTO)
  @ResponseMessage(AnswerMessage.GET_LIST_SUCCESS)
  async getAnswerList(@Query() query: GetAnswerListQueryDTO) {
    return this.answerService.getAnswerList(query)
  }

  @Get(':id')
  @ZodSerializerDto(AnswerResponseDTO)
  @ResponseMessage(AnswerMessage.GET_SUCCESS)
  async getAnswerById(@Param() params: GetAnswerByIdParamsDTO, @I18nLang() lang: string) {
    return this.answerService.getAnswerById(params.id, lang)
  }

  @Put(':id')
  @ZodSerializerDto(AnswerResponseDTO)
  @ResponseMessage(AnswerMessage.UPDATE_SUCCESS)
  async updateAnswer(
    @Param() params: GetAnswerByIdParamsDTO,
    @Body() body: UpdateAnswerBodyDTO
  ) {
    return this.answerService.updateAnswer(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(AnswerMessage.DELETE_SUCCESS)
  async deleteAnswer(@Param() params: GetAnswerByIdParamsDTO) {
    await this.answerService.deleteAnswer(params.id)
  }
}
