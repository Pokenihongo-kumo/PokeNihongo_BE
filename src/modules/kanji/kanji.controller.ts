import {
  KanjiStatsResDTO,
  GetKanjiByIdParamsDTO,
  GetKanjiListQueryDTO,
  KanjiResDTO,
  KanjiListResDTO,
  KanjiManagementListResDTO,
  CreateKanjiWithMeaningsBodyDTO,
  KanjiWithMeaningsResDTO,
  UpdateKanjiWithMeaningsBodyDTO,
  UpdateKanjiWithMeaningsResDTO
} from './dto/kanji.zod-dto'
import { msg, ResponseMessage } from '@/i18n/response-message'
import { KanjiMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  UploadedFile,
  UseInterceptors,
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
import { FileInterceptor } from '@nestjs/platform-express'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import { ZodSerializerDto } from 'nestjs-zod'
import { KanjiService } from './kanji.service'

@Controller('kanji')
export class KanjiController {
  constructor(private readonly kanjiService: KanjiService) {}

  @Get()
  @ZodSerializerDto(KanjiListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetKanjiListQueryDTO) {
    return this.kanjiService.findMany(query)
  }

  @Get('management')
  @ZodSerializerDto(KanjiManagementListResDTO)
  @ResponseMessage(M.GET_MANAGEMENT_LIST_SUCCESS)
  async getKanjiManagementList(@Query() query: GetKanjiListQueryDTO) {
    return this.kanjiService.getKanjiManagementList(query)
  }

  @Get('stats')
  @ZodSerializerDto(KanjiStatsResDTO)
  getStats() {
    return this.kanjiService.getStats()
  }

  @Get('character/:character')
  @ZodSerializerDto(KanjiResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findByCharacter(@Param('character') character: string) {
    return this.kanjiService.findByCharacter(character)
  }

  @Get(':id')
  @ZodSerializerDto(KanjiResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findById(@Param() params: GetKanjiByIdParamsDTO) {
    return this.kanjiService.findById(params.id)
  }

  @Post('with-meanings')
  @UseInterceptors(FileInterceptor('image'))
  @ZodSerializerDto(KanjiWithMeaningsResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async createWithMeanings(
    @Body() body: CreateKanjiWithMeaningsBodyDTO,
    @UploadedFile() image?: Express.Multer.File
  ) {
    return this.kanjiService.createWithMeanings(body, image)
  }

  @Put(':identifier/with-meanings')
  @UseInterceptors(FileInterceptor('image'))
  @ZodSerializerDto(UpdateKanjiWithMeaningsResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async updateWithMeanings(
    @Param('identifier') identifier: string,
    @Body() body: UpdateKanjiWithMeaningsBodyDTO,
    @UploadedFile() image?: Express.Multer.File
  ) {
    return this.kanjiService.updateWithMeanings(identifier, body, image)
  }

  @Delete('all')
  @HttpCode(HttpStatus.OK)
  async deleteAllKanjiData() {
    const data = await this.kanjiService.deleteAllKanjiData()
    // in the request language (was always Vietnamese, P5d D-P5d-4)
    return {
      message: msg(M.DELETE_ALL_SUCCESS, {
        kanji: data.kanjiDeleted,
        readings: data.readingDeleted,
        translations: data.translationDeleted
      }),
      data
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_SUCCESS)
  async delete(@Param() params: GetKanjiByIdParamsDTO) {
    await this.kanjiService.delete(params.id)
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  async importKanji(
    @UploadedFile() file: Express.Multer.File,
    @Body('language') language?: string,
    @ActiveUser('userId') userId?: number
  ) {
    const { data } = await this.kanjiService.importFromXlsx(
      file,
      language || 'vi',
      userId
    )
    // in the request language (was always Vietnamese, P5d D-P5d-4)
    return {
      message: msg(M.IMPORT_XLSX_SUCCESS, {
        created: data.created.length,
        updated: data.updated.length,
        skipped: data.skipped.length
      }),
      data
    }
  }

  @Post('import-txt')
  @UseInterceptors(FileInterceptor('file'))
  async importKanjiFromTxt(
    @UploadedFile() file: Express.Multer.File,
    @Body('language') language?: string
  ) {
    const { data } = await this.kanjiService.importFromTxt(file, language || 'en')
    // in the request language (was always Vietnamese, P5d D-P5d-4)
    return {
      message: msg(M.IMPORT_TXT_SUCCESS, {
        language: data.language,
        created: data.created.length,
        updated: data.updated.length,
        skipped: data.skipped.length
      }),
      data
    }
  }
}
