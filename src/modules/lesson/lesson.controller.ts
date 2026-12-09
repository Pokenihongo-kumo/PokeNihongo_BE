import { ResponseMessage, msg } from '@/i18n/response-message'
import { LessonMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { AuthenticationGuard } from '@/common/guards/authentication.guard'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  CreateLessonBodyDTO,
  GetLessonByIdParamsDTO,
  GetLessonListQueryDTO,
  LessonListResDTO,
  LessonResDTO,
  UpdateLessonBodyDTO
} from './dto/lesson.zod-dto'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { LessonService } from './lesson.service'

@Controller('lessons')
@UseGuards(AuthenticationGuard)
export class LessonController {
  constructor(private readonly lessonService: LessonService) {}

  @Get()
  @ZodSerializerDto(LessonListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async getLessonList(@Query() query: GetLessonListQueryDTO, @I18nLang() lang: string) {
    return this.lessonService.getLessonList(query, lang)
  }

  @Get(':id')
  @ZodSerializerDto(LessonResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async getLessonById(
    @Param() params: GetLessonByIdParamsDTO,
    @Query('lang') titleLang: string | undefined
  ) {
    return this.lessonService.getLessonById(params.id, titleLang)
  }

  @Get('slug/:slug')
  @ZodSerializerDto(LessonResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async getLessonBySlug(
    @Param('slug') slug: string,
    @Query('lang') titleLang: string | undefined
  ) {
    return this.lessonService.getLessonBySlug(slug, titleLang)
  }

  // Lesson CRUD
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ZodSerializerDto(LessonResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async createLesson(
    @Body() body: CreateLessonBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.lessonService.createLesson(body, userId)
  }

  @Put(':id')
  @ZodSerializerDto(LessonResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async updateLesson(
    @Param() params: GetLessonByIdParamsDTO,
    @Body() body: UpdateLessonBodyDTO
  ) {
    return this.lessonService.updateLesson(params.id, body)
  }

  @Patch(':id/toggle-publish')
  @ZodSerializerDto(LessonResDTO)
  async togglePublishLesson(@Param() params: GetLessonByIdParamsDTO) {
    const data = await this.lessonService.togglePublishLesson(params.id)
    return {
      message: msg(data.isPublished ? M.PUBLISH_SUCCESS : M.UNPUBLISH_SUCCESS),
      data
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async deleteLesson(@Param() params: GetLessonByIdParamsDTO) {
    await this.lessonService.deleteLesson(params.id)
  }
}
