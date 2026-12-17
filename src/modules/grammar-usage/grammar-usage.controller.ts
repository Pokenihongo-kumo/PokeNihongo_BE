import { ResponseMessage } from '@/i18n/response-message'
import { GrammarUsageMessage } from '@/i18n/message-keys'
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
  UseGuards
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { AuthenticationGuard } from '@/common/guards/authentication.guard'
import { GrammarUsageService } from './grammar-usage.service'
import {
  CreateGrammarUsageBodyDTO,
  UpdateGrammarUsageBodyDTO,
  GetGrammarUsageByIdParamsDTO,
  GetGrammarUsageListQueryDTO,
  GrammarUsageWithGrammarResponseDTO,
  GrammarUsageListResponseDTO
} from './dto/grammar-usage.zod-dto'
import { MessageResDTO } from '@/shared/dtos/response.dto'

@Controller('grammar-usages')
@UseGuards(AuthenticationGuard)
export class GrammarUsageController {
  constructor(private readonly grammarUsageService: GrammarUsageService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ZodSerializerDto(GrammarUsageWithGrammarResponseDTO)
  @ResponseMessage(GrammarUsageMessage.CREATE_SUCCESS)
  async createGrammarUsage(@Body() body: CreateGrammarUsageBodyDTO) {
    return this.grammarUsageService.createGrammarUsage(body)
  }

  @Get()
  @ZodSerializerDto(GrammarUsageListResponseDTO)
  @ResponseMessage(GrammarUsageMessage.GET_LIST_SUCCESS)
  async getGrammarUsageList(@Query() query: GetGrammarUsageListQueryDTO) {
    return this.grammarUsageService.getGrammarUsageList(query)
  }

  @Get(':id')
  @ZodSerializerDto(GrammarUsageWithGrammarResponseDTO)
  @ResponseMessage(GrammarUsageMessage.GET_SUCCESS)
  async getGrammarUsageById(@Param() params: GetGrammarUsageByIdParamsDTO) {
    return this.grammarUsageService.getGrammarUsageById(params)
  }

  @Put(':id')
  @ZodSerializerDto(GrammarUsageWithGrammarResponseDTO)
  @ResponseMessage(GrammarUsageMessage.UPDATE_SUCCESS)
  async updateGrammarUsage(
    @Param() params: GetGrammarUsageByIdParamsDTO,
    @Body() body: UpdateGrammarUsageBodyDTO
  ) {
    return this.grammarUsageService.updateGrammarUsage(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(GrammarUsageMessage.DELETE_SUCCESS)
  async deleteGrammarUsage(@Param() params: GetGrammarUsageByIdParamsDTO) {
    await this.grammarUsageService.deleteGrammarUsage(params.id)
  }
}
