import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { ResponseMessage } from '@/i18n/response-message'
import { GetGeminiConfigResDTO } from '@/modules/gemini-config/dto/gemini-config.zod-dto'
import { PaginationQueryDTO } from '@/shared/dtos/request.dto'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import { PaginationResponseSchema } from '@/shared/models/response.model'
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
  Put,
  Query
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  AdminSchemaFieldsQueryDTO,
  AdminSchemaFieldsResDTO,
  AdminSchemaQueryDTO,
  AdminSchemaResDTO,
  ApplyPresetBodyDTO,
  ApplyPresetResDTO,
  CreateGeminiConfigBodyDTO,
  CreateGeminiConfigModelBodyDTO,
  CreateGeminiConfigResDTO,
  GeminiConfigModelDetailResDTO,
  GeminiConfigModelResDTO,
  GeminiModelListResDTO,
  GeminiPresetListResDTO,
  GetParamsGeminiConfigDTO,
  IdParamsDTO,
  SeedGeminiModelsResDTO,
  SetConfigModelPolicyBodyDTO,
  UpdateGeminiConfigBodyDTO,
  UpdateGeminiConfigModelBodyDTO,
  UpdateGeminiConfigResDTO
} from './dto/gemini-config.zod-dto'
import { GeminiConfigService } from './gemini-config.service'
import { SchemaIntrospectService } from './schema-introspect.service'

// Admin AI pages of the web. Static paths before ":id" ones.
@Controller('gemini-config')
export class GeminiConfigController {
  constructor(
    private readonly geminiConfigService: GeminiConfigService,
    private readonly schemaIntrospectService: SchemaIntrospectService
  ) {}

  @Get('promt')
  @ZodSerializerDto(PaginationResponseSchema)
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  list(@Query() query: PaginationQueryDTO) {
    return this.geminiConfigService.list(query)
  }

  @Get('models')
  @ZodSerializerDto(GeminiModelListResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  listModels() {
    return this.geminiConfigService.listModels()
  }

  @Get('presets')
  @ZodSerializerDto(GeminiPresetListResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  listPresets() {
    return this.geminiConfigService.listPresets()
  }

  // Idempotent upserts: 200 (not 201)
  @Post('presets/seed-default')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(GeminiPresetListResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  seedPresets() {
    return this.geminiConfigService.seedDefaultPresets()
  }

  @Post('models/seed-default')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(SeedGeminiModelsResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  seedDefaultModels() {
    return this.geminiConfigService.seedDefaultModels()
  }

  @Get('config-models')
  @ZodSerializerDto(PaginationResponseSchema)
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  listConfigModels(@Query() query: PaginationQueryDTO) {
    return this.geminiConfigService.listConfigModels(query)
  }

  @Get('admin/schema')
  @ZodSerializerDto(AdminSchemaResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  getAdminSchema(@Query() { q }: AdminSchemaQueryDTO) {
    const names = this.schemaIntrospectService.listModels().map((m) => m.name)
    return q ? names.filter((n) => n.toLowerCase().includes(q.toLowerCase())) : names
  }

  // Unknown model names are left out
  @Get('admin/schema/fields')
  @ZodSerializerDto(AdminSchemaFieldsResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  getAdminSchemaFields(@Query() { entities }: AdminSchemaFieldsQueryDTO) {
    const fieldsByModel = new Map<string, string[]>(
      this.schemaIntrospectService
        .listModels()
        .map((m) => [m.name, (m.fields || []).map((f: { name: string }) => f.name)])
    )
    const data: Record<string, string[]> = {}
    for (const name of (entities || '').split(',').map((s) => s.trim())) {
      const fields = fieldsByModel.get(name)
      if (fields) data[name] = fields
    }
    return data
  }

  @Get('config-models/:id')
  @ZodSerializerDto(GeminiConfigModelDetailResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  getConfigModelById(@Param() { id }: IdParamsDTO) {
    return this.geminiConfigService.findConfigModelById(id)
  }

  @Post('config-models')
  @ZodSerializerDto(GeminiConfigModelResDTO)
  @ResponseMessage(ENTITY_MESSAGE.CREATE_SUCCESS)
  createConfigModel(
    @Body() body: CreateGeminiConfigModelBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.geminiConfigService.createConfigModel({ data: body, createdById: userId })
  }

  @Put('config-models/:id')
  @ZodSerializerDto(GeminiConfigModelResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  updateConfigModel(
    @Param() { id }: IdParamsDTO,
    @Body() body: UpdateGeminiConfigModelBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.geminiConfigService.updateConfigModel({
      id,
      data: body,
      updatedById: userId
    })
  }

  // Stored as extraParams.policy
  @Patch('config-models/:id/policy')
  @ZodSerializerDto(GeminiConfigModelResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  setConfigModelPolicy(
    @Param() { id }: IdParamsDTO,
    @Body() body: SetConfigModelPolicyBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    const policy = body.policy || (body.purpose || body.entities ? body : {})
    return this.geminiConfigService.updateConfigModelPolicy({
      id,
      policy,
      updatedById: userId
    })
  }

  @Patch('config-models/:id/preset')
  @ZodSerializerDto(ApplyPresetResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  applyPreset(
    @Param() { id }: IdParamsDTO,
    @Body() body: ApplyPresetBodyDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.geminiConfigService.applyPresetToConfigModel({
      id,
      presetKey: body.presetKey,
      updatedById: userId
    })
  }

  @Delete('config-models/:id')
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(ENTITY_MESSAGE.DELETE_SUCCESS)
  deleteConfigModel(@Param() { id }: IdParamsDTO, @ActiveUser('userId') userId: number) {
    return this.geminiConfigService.deleteConfigModel({ id, deletedById: userId })
  }

  @Get('promt/:geminiConfigId')
  @ZodSerializerDto(GetGeminiConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  findById(@Param() params: GetParamsGeminiConfigDTO) {
    return this.geminiConfigService.findById(params.geminiConfigId)
  }

  @Post('promt')
  @ZodSerializerDto(CreateGeminiConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.CREATE_SUCCESS)
  create(@Body() body: CreateGeminiConfigBodyDTO, @ActiveUser('userId') userId: number) {
    return this.geminiConfigService.create({ data: body, createdById: userId })
  }

  @Put('promt/:geminiConfigId')
  @ZodSerializerDto(UpdateGeminiConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  update(
    @Body() body: UpdateGeminiConfigBodyDTO,
    @Param() params: GetParamsGeminiConfigDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.geminiConfigService.update({
      data: body,
      id: params.geminiConfigId,
      updatedById: userId
    })
  }

  @Delete('promt/:geminiConfigId')
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(ENTITY_MESSAGE.DELETE_SUCCESS)
  delete(
    @Param() params: GetParamsGeminiConfigDTO,
    @ActiveUser('userId') userId: number
  ) {
    return this.geminiConfigService.delete({
      id: params.geminiConfigId,
      deletedById: userId
    })
  }
}
