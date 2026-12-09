import { ResponseMessage } from '@/i18n/response-message'
import { UserRewardHistoryMessage } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  CreateUserRewardHistoryBodyDTO,
  GetUserRewardHistoryByIdParamsDTO,
  GetUserRewardHistoryListQueryDTO,
  GetMyRewardHistoryQueryDTO,
  UpdateUserRewardHistoryBodyDTO,
  UserRewardHistoryListResDTO,
  UserRewardHistoryResDTO
} from '@/modules/user-reward-history/dto/user-reward-history.zod-dto'
import { UserRewardHistoryService } from '@/modules/user-reward-history/user-reward-history.service'
import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

@Controller('user-reward-history')
export class UserRewardHistoryController {
  constructor(private readonly userRewardHistoryService: UserRewardHistoryService) {}

  @Post()
  @ZodSerializerDto(UserRewardHistoryResDTO)
  @ResponseMessage(UserRewardHistoryMessage.CREATE_SUCCESS)
  async create(@Body() body: CreateUserRewardHistoryBodyDTO) {
    return this.userRewardHistoryService.create(body)
  }

  @Get()
  @ZodSerializerDto(UserRewardHistoryListResDTO)
  @ResponseMessage(UserRewardHistoryMessage.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserRewardHistoryListQueryDTO) {
    return this.userRewardHistoryService.findAll(query)
  }

  @Get('my')
  @ZodSerializerDto(UserRewardHistoryListResDTO)
  @ResponseMessage(UserRewardHistoryMessage.GET_LIST_SUCCESS)
  async getMy(
    @Query() query: GetMyRewardHistoryQueryDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() languageCode: string
  ) {
    return this.userRewardHistoryService.getMy(userId, query, languageCode)
  }

  @Get(':id')
  @ZodSerializerDto(UserRewardHistoryResDTO)
  @ResponseMessage(UserRewardHistoryMessage.GET_SUCCESS)
  async findOne(@Param() params: GetUserRewardHistoryByIdParamsDTO) {
    return this.userRewardHistoryService.findOne(params.id)
  }

  @Put(':id')
  @ZodSerializerDto(UserRewardHistoryResDTO)
  @ResponseMessage(UserRewardHistoryMessage.UPDATE_SUCCESS)
  async update(
    @Param() params: GetUserRewardHistoryByIdParamsDTO,
    @Body() body: UpdateUserRewardHistoryBodyDTO
  ) {
    return this.userRewardHistoryService.update(params.id, body)
  }

  @Delete(':id')
  @ZodSerializerDto(UserRewardHistoryResDTO)
  @ResponseMessage(UserRewardHistoryMessage.DELETE_SUCCESS)
  async remove(@Param() params: GetUserRewardHistoryByIdParamsDTO) {
    return this.userRewardHistoryService.remove(params.id)
  }
}
