import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { ResponseMessage } from '@/i18n/response-message'
import { MessageResDTO } from '@/shared/dtos/response.dto'
import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import {
  CreateServiceConfigBodyDTO,
  IdParamsDTO,
  ServiceConfigDetailResDTO,
  ServiceConfigListResDTO,
  ServiceConfigResDTO,
  ToggleServiceConfigBodyDTO,
  UpdateServiceConfigBodyDTO
} from '../dto/gemini-config.zod-dto'
import { GeminiConfigService } from '../gemini-config.service'

// Which prompt each AI service uses (one default per service type)
@Controller('gemini-config/service-configs')
export class GeminiServiceConfigController {
  constructor(private readonly geminiConfigService: GeminiConfigService) {}

  @Post()
  @ZodSerializerDto(ServiceConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.CREATE_SUCCESS)
  create(@Body() body: CreateServiceConfigBodyDTO) {
    return this.geminiConfigService.createServiceConfig(body)
  }

  @Get()
  @ZodSerializerDto(ServiceConfigListResDTO)
  @ResponseMessage(ENTITY_MESSAGE.GET_LIST_SUCCESS)
  list() {
    return this.geminiConfigService.listServiceConfigs()
  }

  @Patch(':id/set-default')
  @ZodSerializerDto(ServiceConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  setDefault(@Param() { id }: IdParamsDTO) {
    return this.geminiConfigService.setDefaultServiceConfig(id)
  }

  @Put(':id')
  @ZodSerializerDto(ServiceConfigDetailResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  update(@Param() { id }: IdParamsDTO, @Body() body: UpdateServiceConfigBodyDTO) {
    return this.geminiConfigService.updateServiceConfig(id, body.geminiConfigId)
  }

  @Patch(':id/toggle')
  @ZodSerializerDto(ServiceConfigResDTO)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  toggle(@Param() { id }: IdParamsDTO, @Body() body: ToggleServiceConfigBodyDTO) {
    return this.geminiConfigService.toggleServiceConfig(id, body.isActive)
  }

  @Delete(':id')
  @ZodSerializerDto(MessageResDTO)
  @ResponseMessage(ENTITY_MESSAGE.DELETE_SUCCESS)
  delete(@Param() { id }: IdParamsDTO) {
    return this.geminiConfigService.deleteServiceConfig(id)
  }
}
