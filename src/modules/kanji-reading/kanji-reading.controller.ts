import { ResponseMessage } from '@/i18n/response-message'
import { KanjiReadingMessage } from '@/i18n/message-keys'
import {
  CreateKanjiReadingBodyDTO,
  GetKanjiReadingByIdParamsDTO,
  GetKanjiReadingListQueryDTO,
  GetKanjiReadingsByKanjiIdParamsDTO,
  GetKanjiReadingsByTypeParamsDTO,
  KanjiReadingListResDTO,
  KanjiReadingResDTO,
  UpdateKanjiReadingBodyDTO,
  KanjiReadingStatsResDTO,
  KanjiReadingArrayResDTO,
  KanjiReadingTypeStatsResDTO
} from './dto/kanji-reading.zod-dto'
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
import { KanjiReadingService } from './kanji-reading.service'

@Controller('kanji-reading')
export class KanjiReadingController {
  constructor(private readonly kanjiReadingService: KanjiReadingService) {}

  @Get()
  @ZodSerializerDto(KanjiReadingListResDTO)
  @ResponseMessage(KanjiReadingMessage.GET_LIST_SUCCESS)
  async findMany(@Query() query: GetKanjiReadingListQueryDTO) {
    return this.kanjiReadingService.findMany(query)
  }

  @Get('stats')
  @ResponseMessage(KanjiReadingMessage.GET_STATS_SUCCESS)
  @ZodSerializerDto(KanjiReadingStatsResDTO)
  async getStats() {
    return this.kanjiReadingService.getStats()
  }

  @Get('kanji/:kanjiId')
  @ResponseMessage(KanjiReadingMessage.GET_LIST_SUCCESS)
  @ZodSerializerDto(KanjiReadingArrayResDTO)
  async findByKanjiId(@Param() params: GetKanjiReadingsByKanjiIdParamsDTO) {
    return this.kanjiReadingService.findByKanjiId(params.kanjiId)
  }

  @Get('type/:readingType')
  @ResponseMessage(KanjiReadingMessage.GET_LIST_SUCCESS)
  @ZodSerializerDto(KanjiReadingArrayResDTO)
  async findByReadingType(@Param() params: GetKanjiReadingsByTypeParamsDTO) {
    return this.kanjiReadingService.findByReadingType(params.readingType)
  }

  @Get(':id')
  @ZodSerializerDto(KanjiReadingResDTO)
  @ResponseMessage(KanjiReadingMessage.GET_SUCCESS)
  async findById(@Param() params: GetKanjiReadingByIdParamsDTO) {
    return this.kanjiReadingService.findById(params.id)
  }

  @Post()
  @ZodSerializerDto(KanjiReadingResDTO)
  @ResponseMessage(KanjiReadingMessage.CREATE_SUCCESS)
  async create(@Body() body: CreateKanjiReadingBodyDTO) {
    return this.kanjiReadingService.createReading(body)
  }

  @Put(':id')
  @ZodSerializerDto(KanjiReadingResDTO)
  @ResponseMessage(KanjiReadingMessage.UPDATE_SUCCESS)
  async update(
    @Param() params: GetKanjiReadingByIdParamsDTO,
    @Body() body: UpdateKanjiReadingBodyDTO
  ) {
    return this.kanjiReadingService.updateReading(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(KanjiReadingMessage.DELETE_SUCCESS)
  async delete(@Param() params: GetKanjiReadingByIdParamsDTO) {
    await this.kanjiReadingService.delete(params.id)
  }

  @Delete('kanji/:kanjiId')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(KanjiReadingMessage.DELETE_SUCCESS)
  async deleteByKanjiId(@Param() params: GetKanjiReadingsByKanjiIdParamsDTO) {
    await this.kanjiReadingService.deleteByKanjiId(params.kanjiId)
  }

  @Get('stats/reading-types')
  @ResponseMessage(KanjiReadingMessage.GET_STATS_SUCCESS)
  @ZodSerializerDto(KanjiReadingTypeStatsResDTO)
  async getReadingTypeStats() {
    return this.kanjiReadingService.getReadingTypeStats()
  }
}
