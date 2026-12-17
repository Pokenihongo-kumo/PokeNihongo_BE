import { msg, ResponseMessage } from '@/i18n/response-message'
import { UserTestMessage as M } from '@/i18n/message-keys'
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { UserTestService } from './user-test.service'
import {
  CreateUserTestBodyDTO,
  UpdateUserTestBodyDTO,
  GetUserTestByIdParamsDTO,
  GetUserTestListQueryDTO,
  GetUserTestMyListQueryDTO,
  UserTestResDTO,
  UserTestListResDTO,
  UserTestMyListResDTO,
  InitAllUserTestsResDTO
} from './dto/user-test.zod-dto'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'

@Controller('user-test')
export class UserTestController {
  constructor(private readonly userTestService: UserTestService) {}

  @Post()
  @ResponseMessage(M.CREATE_SUCCESS)
  @ZodSerializerDto(UserTestResDTO)
  async create(@Body() body: CreateUserTestBodyDTO) {
    return this.userTestService.create(body)
  }

  @Get()
  @ZodSerializerDto(UserTestListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetUserTestListQueryDTO, @I18nLang() lang: string) {
    return this.userTestService.findAll(query, lang)
  }

  @Get('my')
  @ZodSerializerDto(UserTestMyListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async getMy(
    @Query() query: GetUserTestMyListQueryDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    const { type, ...rest } = query
    return this.userTestService.findAll({ ...rest, userId, testType: type }, lang, true)
  }

  @Get(':id')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(UserTestResDTO)
  async findOne(@Param() { id }: GetUserTestByIdParamsDTO) {
    return this.userTestService.findOne(id)
  }

  @Put(':id')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(UserTestResDTO)
  async update(
    @Param() { id }: GetUserTestByIdParamsDTO,
    @Body() body: UpdateUserTestBodyDTO
  ) {
    return this.userTestService.update(id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_SUCCESS)
  async delete(@Param() { id }: GetUserTestByIdParamsDTO) {
    await this.userTestService.delete(id)
  }

  @Post('init-all')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(InitAllUserTestsResDTO)
  async initAllUsersTests() {
    const result = await this.userTestService.initAllUsersTests()
    const message =
      result.outcome === 'done'
        ? msg(M.INIT_ALL_SUCCESS, {
            tests: result.data.totalTests,
            users: result.data.totalUsers
          })
        : msg(result.outcome === 'no-users' ? M.INIT_ALL_NO_USERS : M.INIT_ALL_NO_TESTS)
    return { message, data: result.data }
  }

  @Post('auto-update-limit')
  async runAutoTest() {
    // the job returns nothing (no data, no message)
    await this.userTestService.runAutoTest()
  }
}
