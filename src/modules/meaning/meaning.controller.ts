import { ResponseMessage } from '@/i18n/response-message'
import { MeaningMessage } from '@/i18n/message-keys'
import {
  CreateMeaningBodyDTO,
  GetMeaningByIdParamsDTO,
  GetMeaningListQueryDTO,
  GetMeaningsByVocabularyParamsDTO,
  MeaningListResDTO,
  MeaningResDTO,
  UpdateMeaningBodyDTO,
  MeaningsByVocabularyResDTO
} from './dto/meaning.zod-dto'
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
import { MeaningService } from './meaning.service'

@Controller('meaning')
export class MeaningController {
  constructor(private readonly meaningService: MeaningService) {}

  @Get()
  @ZodSerializerDto(MeaningListResDTO)
  @ResponseMessage(MeaningMessage.GET_LIST_SUCCESS)
  async findMany(@Query() query: GetMeaningListQueryDTO) {
    return this.meaningService.findMany(query)
  }

  @Get(':vocabularyId')
  @ResponseMessage(MeaningMessage.GET_SUCCESS)
  @ZodSerializerDto(MeaningsByVocabularyResDTO)
  async findByVocabularyId(@Param() params: GetMeaningsByVocabularyParamsDTO) {
    return this.meaningService.getByVocabularyId(params.vocabularyId)
  }

  @Post()
  @ZodSerializerDto(MeaningResDTO)
  @ResponseMessage(MeaningMessage.CREATE_SUCCESS)
  async create(@Body() body: CreateMeaningBodyDTO) {
    return this.meaningService.createMeaning(body)
  }

  @Put(':id')
  @ZodSerializerDto(MeaningResDTO)
  @ResponseMessage(MeaningMessage.UPDATE_SUCCESS)
  async update(
    @Param() params: GetMeaningByIdParamsDTO,
    @Body() body: UpdateMeaningBodyDTO
  ) {
    return this.meaningService.update(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() params: GetMeaningByIdParamsDTO) {
    return this.meaningService.delete(params.id)
  }

  @Delete('by-vocabulary/:vocabularyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteByVocabularyId(@Param() params: GetMeaningsByVocabularyParamsDTO) {
    await this.meaningService.deleteByVocabularyId(params.vocabularyId)
  }
}
