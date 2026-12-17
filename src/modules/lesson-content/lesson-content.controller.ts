import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { AuthenticationGuard } from '@/common/guards/authentication.guard'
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
import {
  LessonContentListResponseDTO,
  CreateMutiLessonContentBody,
  GetLessonContentListQueryDTO,
  LessonContentFullResDTO
} from './dto/lesson-content.zod-dto'
import { UpdateLessonContentOrder } from './entities/lesson-content.entity'
import { LessonContentService } from './lesson-content.service'

@Controller('lesson-contents')
@UseGuards(AuthenticationGuard)
export class LessonContentController {
  constructor(private readonly lessonContentService: LessonContentService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createLessonContent(@Body() body: CreateMutiLessonContentBody) {
    return await this.lessonContentService.createLessonContent(body)
  }

  @Get()
  @ZodSerializerDto(LessonContentListResponseDTO)
  async getLessonContentList(@Query() query: GetLessonContentListQueryDTO) {
    return await this.lessonContentService.getLessonContentList(query)
  }

  @Get(':lessonId')
  @ZodSerializerDto(LessonContentFullResDTO)
  async getLessonContentFull(
    @Param('lessonId') lessonId: string,
    @Query('lang') lang?: string,
    @ActiveUser('userId') userId?: number
  ) {
    return await this.lessonContentService.getLessonContentFull(
      Number(lessonId),
      lang,
      userId
    )
  }

  // @Get(':id')
  // @ApiOperation({ summary: 'Lấy thông tin nội dung bài học theo ID' })
  // @ApiResponse({ status: 200, description: 'Lấy thông tin nội dung bài học thành công', type: LessonContentResponseSwaggerDTO })
  // @ApiResponse({ status: 404, description: 'Không tìm thấy nội dung bài học' })
  // @ZodSerializerDto(LessonContentResponseDTO)
  // async getLessonContentById(@Param('id') id: string) {
  //     return await this.lessonContentService.getLessonContentById(Number(id))
  // }

  @Put('order')
  async updateLessonContentOrder(@Body() body: UpdateLessonContentOrder) {
    return await this.lessonContentService.updateLessonContentOrder(body)
  }

  @Delete('bulk')
  async deleteMultipleLessonContents(@Body() body: { ids: number[] }) {
    return await this.lessonContentService.deleteMultipleLessonContents(body.ids)
  }

  @Delete(':id')
  async deleteLessonContent(@Param('id') id: string) {
    return await this.lessonContentService.deleteLessonContent(Number(id))
  }
}
