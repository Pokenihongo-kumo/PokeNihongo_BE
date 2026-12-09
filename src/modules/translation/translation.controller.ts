import { ZodSerializerDto } from 'nestjs-zod'
import { ResponseMessage } from '@/i18n/response-message'
import { TranslationMessage } from '@/i18n/message-keys'
import {
  CreateTranslationBodyDTO,
  CreateTranslationsBodyDTO,
  DeleteTranslationsByKeyParamsDTO,
  GetTranslationByIdParamsDTO,
  GetTranslationListQueryDTO,
  GetTranslationsByKeyQueryDTO,
  GetTranslationsByLanguageQueryDTO,
  UpdateTranslationBodyDTO,
  TranslationListResDTO,
  TranslationsByKeyResDTO,
  TranslationResDTO,
  TranslationBulkResDTO
} from './dto/translation.zod-dto'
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
import { TranslationService } from './translation.service'

@Controller('translation')
export class TranslationController {
  constructor(private readonly translationService: TranslationService) {}

  @Get()
  @ResponseMessage(TranslationMessage.GET_LIST_SUCCESS)
  @ZodSerializerDto(TranslationListResDTO)
  async findMany(@Query() query: GetTranslationListQueryDTO) {
    return this.translationService.findMany(query)
  }

  @Get('by-key')
  @ResponseMessage(TranslationMessage.GET_SUCCESS)
  @ZodSerializerDto(TranslationsByKeyResDTO)
  async findByKey(@Query() query: GetTranslationsByKeyQueryDTO) {
    return this.translationService.getByKey(query)
  }

  @Get('by-language')
  @ResponseMessage(TranslationMessage.GET_LIST_SUCCESS)
  @ZodSerializerDto(TranslationListResDTO)
  async findByLanguage(@Query() query: GetTranslationsByLanguageQueryDTO) {
    return this.translationService.findByLanguage(query)
  }

  @Get(':id')
  @ResponseMessage(TranslationMessage.GET_SUCCESS)
  @ZodSerializerDto(TranslationResDTO)
  async findById(@Param() params: GetTranslationByIdParamsDTO) {
    return this.translationService.getById(params.id)
  }

  @Post()
  @ResponseMessage(TranslationMessage.CREATE_SUCCESS)
  @ZodSerializerDto(TranslationResDTO)
  async create(@Body() body: CreateTranslationBodyDTO) {
    return this.translationService.createTranslation(body)
  }

  @Post('bulk')
  @ResponseMessage(TranslationMessage.CREATE_SUCCESS)
  @ZodSerializerDto(TranslationBulkResDTO)
  async createMany(@Body() body: CreateTranslationsBodyDTO) {
    return this.translationService.createTranslations(body)
  }

  @Put(':id')
  @ResponseMessage(TranslationMessage.UPDATE_SUCCESS)
  @ZodSerializerDto(TranslationResDTO)
  async update(
    @Param() params: GetTranslationByIdParamsDTO,
    @Body() body: UpdateTranslationBodyDTO
  ) {
    return this.translationService.updateTranslation(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() params: GetTranslationByIdParamsDTO) {
    return this.translationService.delete(params.id)
  }

  @Delete('by-key/:key')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteByKey(@Param() params: DeleteTranslationsByKeyParamsDTO) {
    await this.translationService.deleteByKey(params.key)
  }
}
