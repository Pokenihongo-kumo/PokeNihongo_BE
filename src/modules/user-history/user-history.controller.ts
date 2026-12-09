import { ResponseMessage } from '@/i18n/response-message'
import { Controller, Get, Query } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { UserHistoryService } from './user-history.service'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { UserHistoryMessage } from '@/i18n/message-keys'
import {
  GetHistoryListQueryDTO,
  GetAdminHistoryListQueryDTO,
  HistoryListResDTO,
  AdminHistoryListResDTO,
  GetRecentExercisesQueryDTO,
  RecentExercisesResDTO,
  HistoryExercisesResDTO,
  HistoryTestsResDTO
} from './dto/user-history.zod-dto'
@Controller('user-history')
export class UserHistoryController {
  constructor(private readonly userHistoryService: UserHistoryService) {}

  @Get()
  @ZodSerializerDto(HistoryListResDTO)
  @ResponseMessage(UserHistoryMessage.GET_LIST_SUCCESS)
  async getHistory(
    @Query() query: GetHistoryListQueryDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.userHistoryService.findHistory(userId, query, lang)
  }

  @Get('admin/all')
  @ZodSerializerDto(AdminHistoryListResDTO)
  @ResponseMessage(UserHistoryMessage.GET_LIST_SUCCESS)
  async getAllHistory(
    @Query() query: GetAdminHistoryListQueryDTO,
    @I18nLang() lang: string
  ) {
    return this.userHistoryService.findAllHistory(query, lang)
  }

  @Get('recent-exercises')
  @ZodSerializerDto(RecentExercisesResDTO)
  @ResponseMessage(UserHistoryMessage.GET_LIST_SUCCESS)
  async getRecentExercises(
    @Query() query: GetRecentExercisesQueryDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.userHistoryService.findRecentExercises(userId, query, lang)
  }

  @Get('history-exercises')
  @ZodSerializerDto(HistoryExercisesResDTO)
  @ResponseMessage(UserHistoryMessage.GET_LIST_SUCCESS)
  async getHistoryExercises(
    @Query() query: GetRecentExercisesQueryDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.userHistoryService.findHistoryExercises(userId, query, lang)
  }

  @Get('history-tests')
  @ZodSerializerDto(HistoryTestsResDTO)
  @ResponseMessage(UserHistoryMessage.GET_LIST_SUCCESS)
  async getHistoryTests(
    @Query() query: GetRecentExercisesQueryDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.userHistoryService.findHistoryTests(userId, query, lang)
  }
}
