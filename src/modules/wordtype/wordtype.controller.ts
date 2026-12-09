import { ApiErrors } from '@/common/decorators/api-errors.decorator'
import { ApiParamsOf, ApiQueryOf } from '@/common/decorators/api-zod-params.decorator'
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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from '@nestjs/swagger'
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

// Swagger: bodies, queries, params and success bodies come from the Zod DTOs;
// errors are listed with @ApiErrors (backend-convention section 2)
@ApiTags('WordType')
@ApiBearerAuth()
@ApiErrors(401, 403)
@Controller('wordtype')
@UseGuards(AuthenticationGuard)
export class WordTypeController {
  // The service returns the word types; the message is the HTTP layer's
  // (statusCode is set by TransformInterceptor from the HTTP status)
  constructor(private readonly wordTypeService: WordTypeService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách loại từ (tên đã dịch), phân trang' })
  @ApiQueryOf(GetWordTypeListQueryDTO)
  @ApiOkResponse({ type: WordTypeListResDTO })
  @ApiErrors(422)
  @ZodSerializerDto(WordTypeListResDTO)
  @ResponseMessage(WordTypeMessage.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetWordTypeListQueryDTO, @I18nLang() lang: string) {
    return this.wordTypeService.findAll(query, lang)
  }

  @Get('stats')
  @ApiOperation({ summary: 'Thống kê loại từ' })
  @ApiOkResponse({ type: WordTypeStatsResDTO })
  @ZodSerializerDto(WordTypeStatsResDTO)
  @ResponseMessage(WordTypeMessage.GET_STATS_SUCCESS)
  async getStats() {
    return this.wordTypeService.getStats()
  }

  @Get('name-key/:nameKey')
  @ApiOperation({ summary: 'Loại từ theo nameKey (ví dụ wordtype.noun.name)' })
  @ApiOkResponse({ type: WordTypeResDTO })
  @ApiErrors(404)
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.GET_SUCCESS)
  async findByNameKey(@Param('nameKey') nameKey: string) {
    return this.wordTypeService.findByNameKey(nameKey)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Loại từ theo ID' })
  @ApiParamsOf(GetWordTypeByIdParamsDTO)
  @ApiOkResponse({ type: WordTypeResDTO })
  @ApiErrors(404, 422)
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.GET_SUCCESS)
  async findById(@Param() params: GetWordTypeByIdParamsDTO) {
    return this.wordTypeService.findById(params.id)
  }

  @Post()
  @ApiOperation({ summary: 'Tạo loại từ' })
  @ApiCreatedResponse({ type: WordTypeResDTO })
  @ApiErrors(409, 422)
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.CREATE_SUCCESS)
  async create(@Body() body: CreateWordTypeBodyDTO) {
    return this.wordTypeService.create(body)
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật loại từ' })
  @ApiParamsOf(GetWordTypeByIdParamsDTO)
  @ApiOkResponse({ type: WordTypeResDTO })
  @ApiErrors(404, 409, 422)
  @ZodSerializerDto(WordTypeResDTO)
  @ResponseMessage(WordTypeMessage.UPDATE_SUCCESS)
  async update(
    @Param() params: GetWordTypeByIdParamsDTO,
    @Body() body: UpdateWordTypeBodyDTO
  ) {
    return this.wordTypeService.update(params.id, body)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa loại từ' })
  @ApiParamsOf(GetWordTypeByIdParamsDTO)
  @ApiOkResponse({ type: MessageResDTO })
  @ApiErrors(404, 422)
  @ResponseMessage(WordTypeMessage.DELETE_SUCCESS)
  async delete(@Param() params: GetWordTypeByIdParamsDTO) {
    await this.wordTypeService.delete(params.id)
  }

  @Post('seed-defaults')
  @ApiOperation({ summary: 'Tạo các loại từ mặc định còn thiếu' })
  @ApiCreatedResponse({ type: MessageResDTO })
  @ResponseMessage(WordTypeMessage.CREATE_DEFAULT_SUCCESS)
  async createDefaultWordTypes() {
    await this.wordTypeService.createDefaultWordTypes()
  }
}
