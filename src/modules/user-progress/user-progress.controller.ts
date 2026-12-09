import {
  InitUserProgressResDTO,
  InitAllUsersProgressResDTO
} from './dto/user-progress.zod-dto'
import { msg, ResponseMessage } from '@/i18n/response-message'
import { UserProgressMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  CreateUserProgressBodyDTO,
  GetUserProgressByIdParamsDTO,
  UserProgressLessonParamsDTO,
  UserProgressUserParamsDTO,
  GetUserProgressListQueryDTO,
  UpdateUserProgressBodyDTO,
  UserProgressListResDTO,
  UserProgressResDTO,
  StartLessonBodyDTO,
  CompleteLessonBodyDTO
} from '@/modules/user-progress/dto/user-progress.zod-dto'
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
import { UserProgressService } from './user-progress.service'

// Admin init routes (the Vietnamese texts are the old fixed messages)
const INIT_MESSAGE = {
  'no-users': M.INIT_NO_USERS,
  'no-lessons': M.INIT_NO_LESSONS,
  done: M.INIT_USER_DONE
} as const

@Controller('user-progress')
export class UserProgressController {
  constructor(private readonly userProgressService: UserProgressService) {}

  @Post()
  @ZodSerializerDto(UserProgressResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async create(@Body() body: CreateUserProgressBodyDTO) {
    return this.userProgressService.create(body)
  }

  @Get()
  @ZodSerializerDto(UserProgressListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserProgressListQueryDTO) {
    return this.userProgressService.findAll(query)
  }

  @Get('my')
  @ZodSerializerDto(UserProgressListResDTO)
  @ResponseMessage(M.GET_MY_SUCCESS)
  async getMy(
    @Query() query: GetUserProgressListQueryDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userProgressService.getMy(userId, query)
  }

  // @Get(':id')
  // @ApiBearerAuth()
  // @ApiOperation({ summary: 'Lấy thông tin tiến độ học tập theo ID' })
  // @ApiResponse({
  //     status: 200,
  //     description: 'Lấy thông tin tiến độ học tập thành công',
  //     type: UserProgressResponseSwaggerDTO
  // })
  // @ZodSerializerDto(UserProgressResDTO)
  // findOne(@Param() params: GetUserProgressByIdParamsDTO) {
  //     return this.userProgressService.findOne(params)
  // }

  // @Get('user/:userId/lesson/:lessonId')
  // @ApiBearerAuth()
  // @ApiOperation({ summary: 'Lấy thông tin tiến độ học tập theo user và lesson' })
  // @ApiResponse({
  //     status: 200,
  //     description: 'Lấy thông tin tiến độ học tập thành công',
  //     type: UserProgressResponseSwaggerDTO
  // })
  // @ZodSerializerDto(UserProgressResDTO)
  // findByUserAndLesson(
  //     @Param('userId') userId: string,
  //     @Param('lessonId') lessonId: string
  // ) {
  //     return this.userProgressService.findByUserAndLesson(parseInt(userId, 10), parseInt(lessonId, 10))
  // }

  @Put(':id')
  @ZodSerializerDto(UserProgressResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async update(
    @Param() params: GetUserProgressByIdParamsDTO,
    @Body() body: UpdateUserProgressBodyDTO
  ) {
    return this.userProgressService.update(params.id, body)
  }

  @Put('user/lesson/:lessonId')
  @ZodSerializerDto(UserProgressResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async updateByUserAndLesson(
    @ActiveUser('userId') userId: number,
    @Param() params: UserProgressLessonParamsDTO,
    @Body() body: UpdateUserProgressBodyDTO
  ) {
    return this.userProgressService.updateByUserAndLesson(userId, params.lessonId, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserProgressResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(@Param() params: GetUserProgressByIdParamsDTO) {
    return this.userProgressService.remove(params.id)
  }

  @Post('start-lesson')
  @ZodSerializerDto(UserProgressResDTO)
  @ResponseMessage(M.START_LESSON_SUCCESS)
  async startLesson(
    @Body() body: StartLessonBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userProgressService.startLesson(userId, body.lessonId)
  }

  @Post('complete-lesson')
  @ZodSerializerDto(UserProgressResDTO)
  @ResponseMessage(M.COMPLETE_LESSON_SUCCESS)
  async completeLesson(
    @Body() body: CompleteLessonBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userProgressService.completeLesson(userId, body.lessonId)
  }

  @Post('admin/init-user-progress/:userId')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(InitUserProgressResDTO)
  async initUserProgressForAdmin(@Param() params: UserProgressUserParamsDTO) {
    const { outcome, data } = await this.userProgressService.initUserProgressForAdmin(
      params.userId
    )
    return { message: msg(INIT_MESSAGE[outcome]), data }
  }

  @Post('admin/init-all-users-progress')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(InitAllUsersProgressResDTO)
  async initAllUsersProgress() {
    const { outcome, data } = await this.userProgressService.initAllUsersProgress()
    return {
      message: msg(outcome === 'done' ? M.INIT_ALL_DONE : INIT_MESSAGE[outcome]),
      data
    }
  }
}
