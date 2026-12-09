import { ResponseMessage } from '@/i18n/response-message'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { PaginationQueryDTO } from '@/shared/dtos/request.dto'
import { PaginationResponseSchema } from '@/shared/models/response.model'
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Patch,
  HttpCode,
  HttpStatus
} from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  CreateGeminiConfigBodyDTO,
  CreateGeminiConfigResDTO,
  GetGeminiConfigResDTO,
  GetParamsGeminiConfigDTO,
  UpdateGeminiConfigBodyDTO,
  UpdateGeminiConfigResDTO
} from '@/modules/gemini-config/dto/gemini-config.zod-dto'
import { GeminiConfigType } from '@prisma/client'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import { GeminiConfigService } from './gemini-config.service'
import {
  CreateGeminiConfigModelBodyDTO,
  UpdateGeminiConfigModelBodyDTO,
  GeminiConfigModelResDTO
} from './dto/gemini-config.zod-dto'
import { SchemaIntrospectService } from './schema-introspect.service'

@Controller('gemini-config')
export class GeminiConfigController {
  constructor(
    private readonly geminiConfigService: GeminiConfigService,
    private readonly schemaIntrospectService: SchemaIntrospectService
  ) {}

  @Get('promt')
  @ZodSerializerDto(PaginationResponseSchema)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  async list(@Query() query: PaginationQueryDTO, @I18nLang() lang: string) {
    return this.geminiConfigService.list(query, lang)
  }

  // Removed legacy endpoints: findByConfigType and seedDefault (moved/replaced by new architecture)

  @Get('models')
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  async listModels(@I18nLang() lang: string) {
    return this.geminiConfigService.listModels(lang)
  }

  // Presets
  @Get('presets')
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  async listPresets(@I18nLang() lang: string) {
    return this.geminiConfigService.listPresets(lang)
  }

  @Post('presets/seed-default')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  async seedPresets(@I18nLang() lang: string) {
    return this.geminiConfigService.seedDefaultPresets(lang)
  }

  @Post('models/seed-default')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  async seedDefaultModels(@I18nLang() lang: string) {
    return this.geminiConfigService.seedDefaultModels(lang)
  }

  // GeminiConfigModel endpoints (static paths first to avoid conflict with ":geminiConfigId")
  @Get('config-models')
  @ZodSerializerDto(PaginationResponseSchema)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  async listConfigModels(@Query() query: PaginationQueryDTO, @I18nLang() lang: string) {
    return this.geminiConfigService.listConfigModels(query as any, lang)
  }

  @Get('admin/schema')
  getAdminSchema(@Query('q') q?: string) {
    const names = this.schemaIntrospectService.listModels().map((m) => m.name)
    const filtered = q
      ? names.filter((n) => n.toLowerCase().includes(String(q).toLowerCase()))
      : names
    return { statusCode: 200, data: filtered, message: 'GET_SUCCESS' }
  }

  @Get('admin/schema/fields')
  getAdminSchemaFields(@Query('entities') entities?: string) {
    const models = this.schemaIntrospectService.listModels()
    const nameToFields = new Map<string, string[]>(
      models.map((m) => [m.name, (m.fields || []).map((f: any) => f.name)])
    )
    const requested = (entities || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => !!s)

    const data: Record<string, string[]> = {}
    for (const n of requested) {
      if (nameToFields.has(n)) data[n] = nameToFields.get(n) as string[]
    }

    return { statusCode: 200, data, message: 'GET_SUCCESS' }
  }

  @Get('config-models/:id')
  @ZodSerializerDto(GeminiConfigModelResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  async getConfigModelById(@Param('id') id: number, @I18nLang() lang: string) {
    return this.geminiConfigService.findConfigModelById(Number(id), lang)
  }

  @Post('config-models')
  @HttpCode(HttpStatus.OK)
  @ZodSerializerDto(GeminiConfigModelResDTO)
  @ResponseMessage(ENTITY_MESSAGE.CREATE_SUCCESS)
  async createConfigModel(
    @Body() body: CreateGeminiConfigModelBodyDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.createConfigModel(
      { data: body, createdById: userId },
      lang
    )
  }

  @Put('config-models/:id')
  @ZodSerializerDto(GeminiConfigModelResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  async updateConfigModel(
    @Param('id') id: number,
    @Body() body: UpdateGeminiConfigModelBodyDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.updateConfigModel(
      { id: Number(id), data: body, updatedById: userId },
      lang
    )
  }

  @Patch('config-models/:id/policy')
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  async setConfigModelPolicy(
    @Param('id') id: number,
    @Body() body: { policy?: any; purpose?: string; entities?: any[] },
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    // Nếu body có "policy" key thì dùng luôn, nếu không thì wrap toàn bộ body thành policy
    const policy = body?.policy || (body?.purpose || body?.entities ? body : {})
    return this.geminiConfigService.updateConfigModelPolicy(
      { id: Number(id), policy, updatedById: userId },
      lang
    )
  }

  @Patch('config-models/:id/preset')
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  async applyPreset(
    @Param('id') id: number,
    @Body() body: { presetKey: string },
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.applyPresetToConfigModel(
      { id: Number(id), presetKey: body?.presetKey, updatedById: userId },
      lang
    )
  }

  @Delete('config-models/:id')
  @ResponseMessage(ENTITY_MESSAGE.DELETE_SUCCESS)
  async deleteConfigModel(
    @Param('id') id: number,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.deleteConfigModel(
      { id: Number(id), deletedById: userId },
      lang
    )
  }

  // Base GeminiConfig endpoints (dynamic path placed AFTER static routes)
  @Get('promt/:geminiConfigId')
  @ZodSerializerDto(GetGeminiConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_SUCCESS)
  async findById(@Param() params: GetParamsGeminiConfigDTO, @I18nLang() lang: string) {
    return this.geminiConfigService.findById(params.geminiConfigId, lang)
  }

  @Post('promt')
  @ZodSerializerDto(CreateGeminiConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.CREATE_SUCCESS)
  async create(
    @Body() body: CreateGeminiConfigBodyDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.create(
      {
        data: body,
        createdById: userId
      },
      lang
    )
  }

  @Put('promt/:geminiConfigId')
  @ZodSerializerDto(UpdateGeminiConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  async update(
    @Body() body: UpdateGeminiConfigBodyDTO,
    @Param() params: GetParamsGeminiConfigDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.update(
      {
        data: body,
        id: params.geminiConfigId,
        updatedById: userId
      },
      lang
    )
  }

  @Delete('promt/:geminiConfigId')
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(ENTITY_MESSAGE.DELETE_SUCCESS)
  async delete(
    @Param() params: GetParamsGeminiConfigDTO,
    @ActiveUser('userId') userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.delete(
      {
        id: params.geminiConfigId,
        deletedById: userId
      },
      lang
    )
  }
}
