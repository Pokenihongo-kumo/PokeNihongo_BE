import { ResponseMessage } from '@/i18n/response-message'
import { UserTestAnswerLogMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  CreateUserTestAnswerLogBodyDTO,
  GetUserTestAnswerLogByIdParamsDTO,
  GetUserTestAnswerLogListQueryDTO,
  UpdateUserTestAnswerLogBodyDTO,
  UserTestAnswerLogListResDTO,
  UserTestAnswerLogResDTO
} from '@/modules/user-test-answer-log/dto/user-test-answer-log.zod-dto'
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
import { UserTestAnswerLogService } from './user-test-answer-log.service'

@Controller('user-test-answer-log')
export class UserTestAnswerLogController {
  constructor(private readonly userTestAnswerLogService: UserTestAnswerLogService) {}

  @Post()
  @ZodSerializerDto(UserTestAnswerLogResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async create(@Body() body: CreateUserTestAnswerLogBodyDTO) {
    return this.userTestAnswerLogService.create(body)
  }

  @Post('upsert')
  @ZodSerializerDto(UserTestAnswerLogResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async upsert(
    @Body() body: CreateUserTestAnswerLogBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userTestAnswerLogService.upsert(body, userId)
  }

  @Get()
  @ZodSerializerDto(UserTestAnswerLogListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserTestAnswerLogListQueryDTO) {
    return this.userTestAnswerLogService.findAll(query)
  }

  @Get(':id')
  @ZodSerializerDto(UserTestAnswerLogResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findOne(@Param() params: GetUserTestAnswerLogByIdParamsDTO) {
    return this.userTestAnswerLogService.findOne(params.id)
  }

  @Put(':id')
  @ZodSerializerDto(UserTestAnswerLogResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async update(
    @Param() params: GetUserTestAnswerLogByIdParamsDTO,
    @Body() body: UpdateUserTestAnswerLogBodyDTO
  ) {
    return this.userTestAnswerLogService.update(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserTestAnswerLogResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(@Param() params: GetUserTestAnswerLogByIdParamsDTO) {
    return this.userTestAnswerLogService.remove(params.id)
  }
}
