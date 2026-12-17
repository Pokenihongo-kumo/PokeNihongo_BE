import { ResponseMessage, msg } from '@/i18n/response-message'
import { UserAIConversationMessage as M } from '@/i18n/message-keys'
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
  Query
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { UserAIConversationService } from './user-ai-conversation.service'
import {
  CreateUserAIConversationBodyDTO,
  UpdateUserAIConversationBodyDTO,
  GetUserAIConversationByConversationParamsDTO,
  GetUserAIConversationByIdParamsDTO,
  GetUserAIConversationListQueryDTO,
  UserAIConversationResDTO,
  UserAIConversationListResDTO,
  UserAIConversationArrayResDTO,
  UserAIConversationDeletedResDTO
} from './dto/user-ai-conversation.zod-dto'
@Controller('user-ai-conversation')
export class UserAIConversationController {
  constructor(private readonly userAIConversationService: UserAIConversationService) {}

  @Post()
  @ZodSerializerDto(UserAIConversationResDTO)
  @ResponseMessage(M.CREATE_SUCCESS)
  async create(
    @Body() body: CreateUserAIConversationBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAIConversationService.create({ ...body, userId })
  }

  @Get()
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(UserAIConversationListResDTO)
  async findAll(
    @Query() query: GetUserAIConversationListQueryDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAIConversationService.findAll(query, userId)
  }

  @Get('conversation/:conversationId')
  @ResponseMessage(M.GET_LIST_SUCCESS)
  @ZodSerializerDto(UserAIConversationArrayResDTO)
  async findByConversationId(
    @Param() { conversationId }: GetUserAIConversationByConversationParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAIConversationService.findByConversationId(conversationId, userId)
  }

  @Get(':id')
  @ZodSerializerDto(UserAIConversationResDTO)
  @ResponseMessage(M.GET_SUCCESS)
  async findOne(
    @Param() { id }: GetUserAIConversationByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAIConversationService.findOne(id, userId)
  }

  @Patch(':id')
  @ZodSerializerDto(UserAIConversationResDTO)
  @ResponseMessage(M.UPDATE_SUCCESS)
  async update(
    @Param() { id }: GetUserAIConversationByIdParamsDTO,
    @Body() body: UpdateUserAIConversationBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAIConversationService.updateOwned(id, userId, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserAIConversationResDTO)
  @ResponseMessage(M.DELETE_SUCCESS)
  async remove(
    @Param() { id }: GetUserAIConversationByIdParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.userAIConversationService.remove(id, userId)
  }

  @Delete('conversation/:conversationId')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(UserAIConversationDeletedResDTO)
  async removeByConversationId(
    @Param() { conversationId }: GetUserAIConversationByConversationParamsDTO,
    @ActiveUser('userId') userId: number
  ) {
    const data = await this.userAIConversationService.removeByConversationId(
      conversationId,
      userId
    )
    return {
      data,
      message: msg(M.DELETE_BY_CONVERSATION_SUCCESS, {
        count: data.deletedCount
      })
    }
  }
}
