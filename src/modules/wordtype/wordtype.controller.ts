import { AuthenticationGuard } from '@/common/guards/authentication.guard'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { WordTypeMessage } from '@/i18n/message-keys'
import { ResponseMessage } from '@/i18n/response-message'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  CreateWordTypeBodyDTO,
  GetWordTypeByIdParamsDTO,
  GetWordTypeListQueryDTO,
  UpdateWordTypeBodyDTO,
  WordTypeListResDTO,
  WordTypeResDTO,
  WordTypeStatsResDTO
} from './dto/wordtype.zod-dto'
import { WordTypeService } from './wordtype.service'

@Controller('wordtype')
@UseGuards(AuthenticationGuard)
export class WordTypeController {
  // The service returns the word types; the message is the HTTP layer's
  // (statusCode is set by TransformInterceptor from the HTTP status)
  constructor(private readonly wordTypeService: WordTypeService) {}

  @Get()
  @ZodSerializerDto(WordTypeListResDTO)
  @ResponseMessage(WordTypeMessage.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetWordTypeListQueryDTO, @I18nLang() lang: string) {
    return this.wordTypeService.findAll(query, lang)
  }

  @Get('stats')
  @ZodSerializerDto(WordTypeStatsResDTO)
  @ResponseMessage(WordTypeMessage.GET_STATS_SUCCESS)
  async getStats() {
    return this.wordTypeService.getStats()
  }

  @Get('name-key/:nameKey')
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.GET_SUCCESS)
  async findByNameKey(@Param('nameKey') nameKey: string) {
    return this.wordTypeService.findByNameKey(nameKey)
  }

  @Get(':id')
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.GET_SUCCESS)
  async findById(@Param() params: GetWordTypeByIdParamsDTO) {
    return this.wordTypeService.findById(params.id)
  }

  @Post()
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.CREATE_SUCCESS)
  async create(@Body() body: CreateWordTypeBodyDTO) {
    return this.wordTypeService.create(body)
  }

  @Put(':id')
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.UPDATE_SUCCESS)
  async update(
    @Param() params: GetWordTypeByIdParamsDTO,
    @Body() body: UpdateWordTypeBodyDTO
  ) {
    return this.wordTypeService.update(params.id, body)
  }

  @Delete(':id')
  @ResponseMessage(WordTypeMessage.DELETE_SUCCESS)
  async delete(@Param() params: GetWordTypeByIdParamsDTO) {
    await this.wordTypeService.delete(params.id)
  }

  @Post('seed-defaults')
  @ResponseMessage(WordTypeMessage.CREATE_DEFAULT_SUCCESS)
  async createDefaultWordTypes() {
    await this.wordTypeService.createDefaultWordTypes()
  }
}
