import { LanguageSupportResDTO } from './dto/languages.zod-dto'
import { ResponseMessage } from '@/i18n/response-message'
import { LanguagesMessage } from '@/i18n/message-keys'
import {
  CreateLanguagesBodyDTO,
  UpdateLanguagesBodyDTO,
  GetLanguagesByIdParamsDTO,
  GetLanguagesListQueryDTO,
  GetLanguagesByCodeParamsDTO,
  LanguagesResDTO,
  LanguagesListResDTO
} from './dto/languages.dto'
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
import { LanguagesService } from './languages.service'

@Controller('languages')
export class LanguagesController {
  constructor(private readonly languagesService: LanguagesService) {}

  @Get()
  @ZodSerializerDto(LanguagesListResDTO)
  @ResponseMessage(LanguagesMessage.GET_LIST_SUCCESS)
  async findMany(@Query() query: GetLanguagesListQueryDTO) {
    return this.languagesService.findMany(query)
  }

  @Get('check/:code')
  @ZodSerializerDto(LanguageSupportResDTO)
  async checkLanguageSupport(@Param() params: GetLanguagesByCodeParamsDTO) {
    const supported = await this.languagesService.isLanguageSupported(params.code)
    return { supported }
  }

  @Get(':id')
  @ZodSerializerDto(LanguagesResDTO)
  @ResponseMessage(LanguagesMessage.GET_SUCCESS)
  async findById(@Param() params: GetLanguagesByIdParamsDTO) {
    return this.languagesService.findById(params.id)
  }

  @Get('by-code/:code')
  @ZodSerializerDto(LanguagesResDTO)
  @ResponseMessage(LanguagesMessage.GET_SUCCESS)
  async findByCode(@Param() params: GetLanguagesByCodeParamsDTO) {
    return this.languagesService.findByCode(params)
  }

  @Post()
  @ZodSerializerDto(LanguagesResDTO)
  @ResponseMessage(LanguagesMessage.CREATE_SUCCESS)
  async create(@Body() body: CreateLanguagesBodyDTO) {
    return this.languagesService.create(body)
  }

  @Put(':id')
  @ZodSerializerDto(LanguagesResDTO)
  @ResponseMessage(LanguagesMessage.UPDATE_SUCCESS)
  async update(
    @Param() params: GetLanguagesByIdParamsDTO,
    @Body() body: UpdateLanguagesBodyDTO
  ) {
    return this.languagesService.update(params.id, body)
  }

  @Put('by-code/:code')
  @ZodSerializerDto(LanguagesResDTO)
  @ResponseMessage(LanguagesMessage.UPDATE_SUCCESS)
  async updateByCode(
    @Param() params: GetLanguagesByCodeParamsDTO,
    @Body() body: UpdateLanguagesBodyDTO
  ) {
    return this.languagesService.updateByCode(params.code, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(LanguagesMessage.DELETE_SUCCESS)
  async delete(@Param() params: GetLanguagesByIdParamsDTO) {
    await this.languagesService.delete(params.id)
  }

  @Delete('by-code/:code')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(LanguagesMessage.DELETE_SUCCESS)
  async deleteByCode(@Param() params: GetLanguagesByCodeParamsDTO) {
    await this.languagesService.deleteByCode(params.code)
  }

  @Post('create-default')
  async createDefaultLanguages() {
    // seeds the rows; nothing to return (data: null)
    await this.languagesService.createDefaultLanguages()
  }
}
