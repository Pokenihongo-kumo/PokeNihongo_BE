import { ZodSerializerDto } from 'nestjs-zod'
import { ResponseMessage } from '@/i18n/response-message'
import { SrsReviewMessage as M } from '@/i18n/message-keys'
import {
  Controller,
  Get,
  Query,
  Param,
  Post,
  Body,
  Patch,
  HttpCode,
  HttpStatus
} from '@nestjs/common'
import { SrsReviewService } from './user-srs-review.service'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import {
  UpsertSrsReviewBodyDTO,
  ListSrsQueryDTO,
  ListSrsTodayQueryDTO,
  SrsReviewIdParamsDTO,
  SrsReviewListResDTO,
  SrsReviewTodayResDTO,
  SrsReviewDetailResDTO,
  SrsReviewResDTO
} from './dto/user-srs-review.zod-dto'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

@Controller('user-srs-review')
export class SrsReviewController {
  constructor(private readonly srsService: SrsReviewService) {}

  @Get()
  // The service answers the whole envelope (this used to wrap it in a second
  // one with message 'GET_SUCCESS')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(SrsReviewListResDTO)
  async list(@ActiveUser('userId') userId: number, @Query() query: ListSrsQueryDTO) {
    return this.srsService.list(userId, query)
  }

  @Get('my')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(SrsReviewTodayResDTO)
  async listMyToday(
    @ActiveUser('userId') userId: number,
    @Query() query: ListSrsTodayQueryDTO,
    @I18nLang() lang: string
  ) {
    return this.srsService.listToday(userId, query, lang)
  }

  @Get(':id')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(SrsReviewDetailResDTO)
  async getOne(
    @ActiveUser('userId') userId: number,
    @Param() params: SrsReviewIdParamsDTO,
    @I18nLang() lang: string
  ) {
    return this.srsService.getDetailBySrsId(userId, params.id, lang)
  }

  @Post('upsert')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.UPSERT_SUCCESS)
  @ZodSerializerDto(SrsReviewResDTO)
  async upsert(
    @ActiveUser('userId') userId: number,
    @Body() body: UpsertSrsReviewBodyDTO
  ) {
    return this.srsService.upsert(userId, body)
  }

  @Patch(':id/read')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(SrsReviewResDTO)
  async markRead(
    @ActiveUser('userId') userId: number,
    @Param() params: SrsReviewIdParamsDTO
  ) {
    return this.srsService.markRead(userId, params.id)
  }
}
