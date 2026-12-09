import { ResponseMessage } from '@/i18n/response-message'
import { GrammarMessage } from '@/i18n/message-keys'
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
import { GrammarService } from './grammar.service'
import {
  CreateGrammarBodyDTO,
  UpdateGrammarBodyDTO,
  CreateGrammarBasicBodyDTO,
  GetGrammarByIdParamsDTO,
  GetGrammarListQueryDTO,
  GrammarResponseDTO,
  GrammarListResDTO,
  GrammarDetailResDTO
} from './dto/grammar.zod-dto'
import { MessageResDTO } from '@/shared/dtos/response.dto'

@Controller('grammars')
@UseGuards(AuthenticationGuard)
export class GrammarController {
  constructor(private readonly grammarService: GrammarService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ZodSerializerDto(GrammarResponseDTO)
  @ResponseMessage(GrammarMessage.CREATE_SUCCESS)
  async createGrammar(@Body() body: CreateGrammarBodyDTO) {
    return this.grammarService.createGrammar(body)
  }

  @Get()
  @ResponseMessage(GrammarMessage.GET_LIST_SUCCESS)
  @ZodSerializerDto(GrammarListResDTO)
  async getGrammarList(@Query() query: GetGrammarListQueryDTO) {
    return this.grammarService.getGrammarList(query)
  }

  @Get(':id')
  @ResponseMessage(GrammarMessage.GET_SUCCESS)
  @ZodSerializerDto(GrammarDetailResDTO)
  async getGrammarById(@Param() params: GetGrammarByIdParamsDTO) {
    return this.grammarService.getGrammarById(params.id)
  }

  @Put(':id')
  @ResponseMessage(GrammarMessage.UPDATE_SUCCESS)
  @ZodSerializerDto(GrammarResponseDTO)
  async updateGrammar(
    @Param() params: GetGrammarByIdParamsDTO,
    @Body() body: UpdateGrammarBodyDTO
  ) {
    return this.grammarService.updateGrammar(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(GrammarMessage.DELETE_SUCCESS)
  async deleteGrammar(@Param() params: GetGrammarByIdParamsDTO) {
    await this.grammarService.deleteGrammar(params.id)
  }
}
