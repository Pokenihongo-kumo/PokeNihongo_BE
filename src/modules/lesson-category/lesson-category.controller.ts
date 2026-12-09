import { ResponseMessage, msg } from '@/i18n/response-message'
import { LessonCategoryMessage } from '@/i18n/message-keys'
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
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { AuthenticationGuard } from '@/common/guards/authentication.guard'
import { LessonCategoryService } from './lesson-category.service'
import {
  CreateLessonCategoryBodyDTO,
  UpdateLessonCategoryBodyDTO,
  GetLessonCategoryByIdParamsDTO,
  GetLessonCategoryListQueryDTO,
  LessonCategoryEntityResponseDTO,
  LessonCategoryResponseDTO,
  LessonCategoryListResponseDTO
} from './dto/lesson-category.zod-dto'
import { MessageResDTO } from '@/shared/dtos/response.dto'

@Controller('lesson-categories')
@UseGuards(AuthenticationGuard)
export class LessonCategoryController {
  constructor(private readonly lessonCategoryService: LessonCategoryService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  // Writes return the stored row (nameKey); was the translated view schema: 500
  @ZodSerializerDto(LessonCategoryEntityResponseDTO)
  @ResponseMessage(LessonCategoryMessage.CREATE_SUCCESS)
  async createLessonCategory(@Body() body: CreateLessonCategoryBodyDTO) {
    return this.lessonCategoryService.createLessonCategory(body)
  }

  @Post('create-defaults')
  @HttpCode(HttpStatus.CREATED)
  async createDefaultLessonCategories() {
    const results = await this.lessonCategoryService.createDefaultLessonCategories()
    // the page fields of this route's old answer are kept
    return {
      data: results,
      page: 1,
      limit: results.length,
      total: results.length,
      totalPages: 1,
      message: msg(LessonCategoryMessage.CREATE_DEFAULT_SUCCESS)
    }
  }

  @Put(':id')
  @ZodSerializerDto(LessonCategoryEntityResponseDTO)
  @ResponseMessage(LessonCategoryMessage.UPDATE_SUCCESS)
  async updateLessonCategory(
    @Param() params: GetLessonCategoryByIdParamsDTO,
    @Body() body: UpdateLessonCategoryBodyDTO
  ) {
    return this.lessonCategoryService.updateLessonCategory(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(LessonCategoryMessage.DELETE_SUCCESS)
  async deleteLessonCategory(@Param() params: GetLessonCategoryByIdParamsDTO) {
    await this.lessonCategoryService.deleteLessonCategory(params.id)
  }

  @Get()
  @ZodSerializerDto(LessonCategoryListResponseDTO)
  @ResponseMessage(LessonCategoryMessage.GET_LIST_SUCCESS)
  async getLessonCategoryList(
    @Query() query: GetLessonCategoryListQueryDTO,
    @I18nLang() lang: string
  ) {
    return this.lessonCategoryService.getLessonCategoryList(query, lang)
  }

  @Get('by-id/:id')
  @ZodSerializerDto(LessonCategoryResponseDTO)
  @ResponseMessage(LessonCategoryMessage.GET_SUCCESS)
  async getLessonCategoryById(
    @Param() params: GetLessonCategoryByIdParamsDTO,
    @I18nLang() lang: string
  ) {
    return this.lessonCategoryService.getLessonCategoryById(params, lang)
  }

  @Get('by-slug/:slug')
  @ZodSerializerDto(LessonCategoryResponseDTO)
  @ResponseMessage(LessonCategoryMessage.GET_SUCCESS)
  async getLessonCategoryBySlug(@Param('slug') slug: string, @I18nLang() lang: string) {
    return this.lessonCategoryService.getLessonCategoryBySlug(slug, lang)
  }
}
