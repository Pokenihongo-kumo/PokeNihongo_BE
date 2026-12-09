import { ResponseMessage } from '@/i18n/response-message'
import { UserAnswerLogMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  CreateUserAnswerLogBodyDTO,
  GetUserAnswerLogByIdParamsDTO,
  GetUserAnswerLogListQueryDTO,
  UpdateUserAnswerLogBodyDTO,
  UserAnswerLogListResDTO,
  UserAnswerLogResDTO
} from '@/modules/user-answer-log/dto/user-answer-log.zod-dto'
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
import { UserAnswerLogService } from './user-answer-log.service'

@Controller('user-answer-log')
export class UserAnswerLogController {
  constructor(private readonly userAnswerLogService: UserAnswerLogService) {}

  @Post()
  @ZodSerializerDto(UserAnswerLogResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async create(@Body() body: CreateUserAnswerLogBodyDTO) {
    return this.userAnswerLogService.create(body)
  }

  @Post('upsert')
  @ZodSerializerDto(UserAnswerLogResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async upsert(
    @Body() body: CreateUserAnswerLogBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAnswerLogService.upsert(body, userId)
  }

  @Get()
  @ZodSerializerDto(UserAnswerLogListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserAnswerLogListQueryDTO) {
    return this.userAnswerLogService.findAll(query)
  }

  @Get(':id')
  @ZodSerializerDto(UserAnswerLogResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findOne(@Param() params: GetUserAnswerLogByIdParamsDTO) {
    return this.userAnswerLogService.findOne(params.id)
  }

  @Put(':id')
  @ZodSerializerDto(UserAnswerLogResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async update(
    @Param() params: GetUserAnswerLogByIdParamsDTO,
    @Body() body: UpdateUserAnswerLogBodyDTO
  ) {
    return this.userAnswerLogService.update(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserAnswerLogResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(@Param() params: GetUserAnswerLogByIdParamsDTO) {
    return this.userAnswerLogService.remove(params.id)
  }
}
