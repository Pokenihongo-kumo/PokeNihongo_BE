import { ResponseMessage, msg } from '@/i18n/response-message'
import { TestSetMessage as M } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import {
  GetTestSetByIdParamsDTO,
  GetTestSetListQueryDTO,
  UpdateTestSetBodyDTO,
  TestSetListResDTO,
  CreateTestSetWithMeaningsBodyDTO,
  UpdateTestSetWithMeaningsBodyDTO,
  UpsertTestSetWithQuestionBanksBodyDTO,
  TestSetUpsertResDTO,
  TestSetRowResDTO,
  TestSetFullResDTO
} from './dto/testset.zod-dto'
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
import { TestSetService } from './testset.service'

@Controller('testset')
export class TestSetController {
  constructor(private readonly testSetService: TestSetService) {}

  @Post('upsert-with-question-banks')
  @ZodSerializerDto(TestSetUpsertResDTO)
  async upsertTestSetWithQuestionBanks(
    @Body() body: UpsertTestSetWithQuestionBanksBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    const data = await this.testSetService.upsertTestSetWithQuestionBanks(body, userId)
    // POST: 201 for both (the status is not switched on update)
    return {
      message: msg(body.id ? M.UPDATE_SUCCESS : M.CREATE_SUCCESS),
      data
    }
  }

  @Post('with-meanings')
  @ResponseMessage(M.CREATE_SUCCESS)
  @ZodSerializerDto(TestSetRowResDTO)
  async createTestSetWithMeanings(
    @Body() body: CreateTestSetWithMeaningsBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.testSetService.createTestSetWithMeanings(body, userId)
  }

  @Get()
  @ZodSerializerDto(TestSetListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAll(@Query() query: GetTestSetListQueryDTO) {
    return this.testSetService.findAll(query)
  }

  @Get('basic')
  @ZodSerializerDto(TestSetListResDTO)
  @ResponseMessage(M.GET_LIST_SUCCESS)
  async findAllBasic(@Query() query: GetTestSetListQueryDTO) {
    return this.testSetService.findAll(query)
  }

  @Get(':id')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(TestSetRowResDTO)
  async findOne(@Param() params: GetTestSetByIdParamsDTO, @I18nLang() lang: string) {
    return this.testSetService.findOne(params.id, lang)
  }

  @Get(':id/with-question-banks-full')
  @ResponseMessage(M.GET_SUCCESS)
  @ZodSerializerDto(TestSetFullResDTO)
  async findOneWithQuestionBanksFull(@Param() params: GetTestSetByIdParamsDTO) {
    return this.testSetService.findOneWithQuestionBanksFull(params.id)
  }

  @Put(':id')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(TestSetRowResDTO)
  async updateTestSet(
    @Param() params: GetTestSetByIdParamsDTO,
    @Body() body: UpdateTestSetBodyDTO
  ) {
    return this.testSetService.updateTestSet(params.id, body)
  }

  @Put(':id/with-meanings')
  @ResponseMessage(M.UPDATE_SUCCESS)
  @ZodSerializerDto(TestSetRowResDTO)
  async updateTestSetWithMeanings(
    @Param() params: GetTestSetByIdParamsDTO,
    @Body() body: UpdateTestSetWithMeaningsBodyDTO
  ) {
    return this.testSetService.updateTestSetWithMeanings(params.id, body)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(M.DELETE_SUCCESS)
  @ZodSerializerDto(TestSetRowResDTO)
  async deleteTestSet(@Param() params: GetTestSetByIdParamsDTO) {
    return this.testSetService.deleteTestSet(params.id)
  }
}
