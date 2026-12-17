import {
  VocabularyMeaningAddedResDTO,
  VocabularyCreateFullResDTO
} from './dto/vocabulary.zod-dto'
import { VocabularyMessage as M } from '@/i18n/message-keys'
import { msg, ResponseMessage } from '@/i18n/response-message'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { IsPublic } from '@/common/decorators/auth.decorator'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import {
  CreateVocabularyBodyDTO,
  GetVocabularyByIdParamsDTO,
  GetVocabularyListQueryDTO,
  UpdateVocabularyBodyDTO,
  VocabularyListResDTO,
  VocabularyResDTO,
  VocabularyStatisticsResDTO,
  VocabularySearchQueryDTO,
  VocabularySearchResDTO,
  VocabularyDetailResDTO,
  VocabularySearchHistoryQueryDTO,
  VocabularySearchHistoryResDTO,
  AddMeaningToVocabularyDTO,
  CreateVocabularyFullMultipartDTO,
  CreateVocabularyFullResponseDTO
} from '@/modules/vocabulary/dto/vocabulary.zod-dto'
import { VocabularyNotFoundException } from '@/modules/vocabulary/dto/vocabulary.error'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common'
import {
  FileInterceptor,
  FilesInterceptor,
  FileFieldsInterceptor
} from '@nestjs/platform-express'
import { ZodSerializerDto } from 'nestjs-zod'
import { CloudinaryMultiMulterConfig } from '@/modules/upload/cloudinary/multer.config'
import { VocabularyImportService } from './vocabulary-import.service'
import { VocabularyService } from './vocabulary.service'

@Controller('vocabulary')
export class VocabularyController {
  constructor(
    private readonly vocabularyService: VocabularyService,
    private readonly vocabularyImport: VocabularyImportService
  ) {}

  @Put('by-word/:wordJp')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'imageUrl', maxCount: 1 },
        { name: 'audioUrl', maxCount: 1 }
      ],
      CloudinaryMultiMulterConfig
    )
  )
  @ZodSerializerDto(VocabularyResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async updateByWordJp(
    @Param('wordJp') wordJp: string,
    // Multipart, not validated (as before): only these two fields are read
    @Body() body: { wordJp?: string; reading?: string },
    @UploadedFiles()
    files?: { imageUrl?: Express.Multer.File[]; audioUrl?: Express.Multer.File[] },
    // A query value is a string: without the pipe "false" was truthy and every
    // update without an audio file regenerated the audio with TTS
    @Query('regenerateAudio', new ParseBoolPipe({ optional: true }))
    regenerateAudio?: boolean,
    @ActiveUser('userId') userId?: number
  ) {
    const imageFile = files?.imageUrl?.[0]
    const audioFile = files?.audioUrl?.[0]

    // Tìm vocabulary theo wordJp
    const vocabulary = await this.vocabularyService.findByWordJp(wordJp)
    if (!vocabulary) {
      throw new VocabularyNotFoundException()
    }

    const updateData: any = {}
    if (body.wordJp) updateData.wordJp = body.wordJp
    if (body.reading) updateData.reading = body.reading

    return this.vocabularyService.update(
      vocabulary.id,
      updateData,
      imageFile,
      audioFile,
      regenerateAudio
    )
  }

  @Post('import')
  @UseInterceptors(FilesInterceptor('files'))
  async importVocabulary(
    @UploadedFiles() files: Express.Multer.File[],
    @ActiveUser('userId') userId?: number,
    @Query('language') language?: string,
    @Query('updateLevelN') updateLevelN?: string,
    @Query('levelN') levelN?: string
  ) {
    const parsedLevelN =
      levelN !== undefined && levelN !== null && levelN !== ''
        ? Number(levelN)
        : undefined
    const allowUpdateLevelN =
      parsedLevelN !== undefined || updateLevelN === 'true' || updateLevelN === '1'
    const data = await this.vocabularyImport.importFromXlsxFiles(
      files,
      userId,
      language,
      allowUpdateLevelN,
      parsedLevelN
    )
    return {
      message: msg(M.IMPORT_XLSX_SUCCESS, {
        created: data.created.length,
        skipped: data.skipped.length
      }),
      data
    }
  }

  @Post('import-txt')
  @UseInterceptors(FileInterceptor('file'))
  async importVocabularyTxt(
    @UploadedFile() file: Express.Multer.File,
    @ActiveUser('userId') userId?: number,
    @Query('language') language?: string
  ) {
    const data = await this.vocabularyImport.importFromTxt(file, userId, language)
    return {
      message: msg(M.IMPORT_TXT_SUCCESS, {
        created: data.created.length,
        skipped: data.skipped.length
      }),
      data
    }
  }

  @Get()
  @ZodSerializerDto(VocabularyListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  findAll(@Query() query: GetVocabularyListQueryDTO, @I18nLang() lang: string) {
    return this.vocabularyService.findAll(query, lang)
  }

  @Get('search')
  @ZodSerializerDto(VocabularySearchResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  search(
    @Query() query: VocabularySearchQueryDTO,
    @I18nLang() lang: string,
    @ActiveUser('userId') userId?: number
  ) {
    return this.vocabularyService.search(
      query.keyword,
      lang,
      query.currentPage,
      query.pageSize,
      userId
    )
  }

  @Get('search/:id')
  @ZodSerializerDto(VocabularyDetailResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  findOneBySearch(
    @Param() params: GetVocabularyByIdParamsDTO,
    @I18nLang() lang: string,
    @ActiveUser('userId') userId?: number
  ) {
    return this.vocabularyService.findOneDetail(params.id, lang, userId)
  }

  @Get('search-history')
  @ZodSerializerDto(VocabularySearchHistoryResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  getSearchHistory(
    @Query() query: VocabularySearchHistoryQueryDTO,
    @I18nLang() lang: string,
    @ActiveUser('userId') userId: number
  ) {
    return this.vocabularyService.getSearchHistory(
      userId,
      query.currentPage,
      query.pageSize,
      lang
    )
  }

  @Get('statistics')
  @ZodSerializerDto(VocabularyStatisticsResDTO)
  @ResponseMessage(M.GET_STATS_SUCCESS)
  getStatistics() {
    return this.vocabularyService.getStatistics()
  }

  @Get(':id')
  @ZodSerializerDto(VocabularyResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  findOne(@Param() params: GetVocabularyByIdParamsDTO, @I18nLang() lang: string) {
    return this.vocabularyService.findOne(params.id, lang)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(VocabularyResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  remove(@Param() params: GetVocabularyByIdParamsDTO) {
    return this.vocabularyService.remove(params.id)
  }

  @Post('add-meaning')
  @ResponseMessage(M.MEANING_ADDED)
  @ZodSerializerDto(VocabularyMeaningAddedResDTO)
  addMeaning(@Body() body: AddMeaningToVocabularyDTO) {
    const { vocabularyId, ...meaningData } = body
    return this.vocabularyService.addMeaningToExistingVocabulary(
      vocabularyId,
      meaningData
    )
  }

  @Post('full')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'audioFile', maxCount: 1 },
      { name: 'imageFile', maxCount: 1 }
    ])
  )
  @ZodSerializerDto(VocabularyCreateFullResDTO)
  async createFull(
    @Body() body: CreateVocabularyFullMultipartDTO,
    @UploadedFiles()
    files: { audioFile?: Express.Multer.File[]; imageFile?: Express.Multer.File[] },
    @ActiveUser('userId') userId?: number
  ) {
    const audioFile = files?.audioFile?.[0]
    const imageFile = files?.imageFile?.[0]

    // Convert multipart data to standard format
    const data = {
      word_jp: body.word_jp,
      reading: body.reading,
      level_n: body.level_n,
      word_type_id: body.word_type_id,
      translations: body.translations as any // Already parsed by Zod transform
    }

    const result = await this.vocabularyService.createFullVocabularyWithFiles(
      data,
      audioFile,
      imageFile,
      userId
    )
    // an existing word only gets the new meaning
    return {
      data: result.data,
      message: msg(result.meaningAdded ? M.ADD_MEANING_SUCCESS : M.CREATE_FULL_SUCCESS)
    }
  }

  //#endregion

  //#region Create Multiple Sample Vocabularies
  @Post('create-sample-vocabularies')
  @ZodSerializerDto(VocabularyListResDTO)
  async createSampleVocabularies(@ActiveUser('userId') userId: number | undefined) {
    const { data } = await this.vocabularyImport.createSampleVocabularies(userId)
    return {
      message: msg(M.CREATE_SAMPLE_SUCCESS, { count: data.results.length }),
      data
    }
  }
  //#endregion
}
