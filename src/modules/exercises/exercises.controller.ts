import { ZodSerializerDto } from 'nestjs-zod'
import { ResponseMessage } from '@/i18n/response-message'
import { ExercisesMessage as M } from '@/i18n/message-keys'
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus
} from '@nestjs/common'
import { AuthenticationGuard } from '@/common/guards/authentication.guard'
import { ExercisesService } from './exercises.service'
import {
  CreateExercisesBodyDTO,
  UpdateExercisesBodyDTO,
  GetExercisesByIdParamsDTO,
  GetExercisesByLessonParamsDTO,
  GetExercisesListQueryDTO,
  ExerciseResDTO,
  ExerciseListResDTO,
  ExerciseDetailResDTO,
  ExercisePlainResDTO,
  ExercisesByLessonResDTO
} from './dto/exercises.zod-dto'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

@Controller('exercises')
@UseGuards(AuthenticationGuard)
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Post()
  @ResponseMessage(M.CREATE_SUCCESS)
  @ZodSerializerDto(ExerciseResDTO)
  async create(@Body() body: CreateExercisesBodyDTO) {
    return this.exercisesService.create(body)
  }

  @Get()
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(ExerciseListResDTO)
  async getExercisesList(@Query() query: GetExercisesListQueryDTO) {
    return this.exercisesService.getExercisesList(query)
  }

  @Get(':id')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(ExerciseDetailResDTO)
  async getExercisesById(@Param() params: GetExercisesByIdParamsDTO) {
    return this.exercisesService.getExercisesById(params.id)
  }

  @Get(':id/plain')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(ExercisePlainResDTO)
  async getExercisesByIdPlain(@Param() params: GetExercisesByIdParamsDTO) {
    return this.exercisesService.getExercisesByIdHaveQuestionBanks(params.id)
  }

  @Get('lesson/:lessonId')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(ExercisesByLessonResDTO)
  async getExercisesByLessonId(
    @Param() params: GetExercisesByLessonParamsDTO,
    @I18nLang() lang: string
  ) {
    return this.exercisesService.getExercisesByLessonId(params.lessonId, lang)
  }

  @Put(':id')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(ExerciseResDTO)
  async update(
    @Param() params: GetExercisesByIdParamsDTO,
    @Body() body: UpdateExercisesBodyDTO
  ) {
    return this.exercisesService.update(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_SUCCESS)
  async delete(@Param() params: GetExercisesByIdParamsDTO) {
    await this.exercisesService.delete(params.id)
  }
}
