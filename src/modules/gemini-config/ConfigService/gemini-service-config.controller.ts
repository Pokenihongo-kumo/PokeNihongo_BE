import { ResponseMessage } from '@/i18n/response-message'
import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common'
import { ZodSerializerDto } from 'nestjs-zod'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { ActiveUser } from '@/common/decorators/active-user.decorator'
import { GeminiConfigService } from '../gemini-config.service'
import { MessageResDTO } from '@/shared/dtos/response.dto'

@Controller('gemini-config/service-configs')
export class GeminiServiceConfigController {
  constructor(private readonly geminiConfigService: GeminiConfigService) {}

  @Post()
  create(
    @Body()
    body: {
      serviceType: any
      geminiConfigId: number
      isDefault?: boolean
      isActive?: boolean
    },
    @ActiveUser('userId') _userId: number,
    @I18nLang() lang: string
  ) {
    return this.geminiConfigService.createServiceConfig(body as any)
  }

  @Get()
  list(@I18nLang() _lang: string) {
    return this.geminiConfigService.listServiceConfigs()
  }

  @Patch(':id/set-default')
  setDefault(@Param('id') id: number) {
    return this.geminiConfigService.setDefaultServiceConfig(Number(id))
  }

  @Put(':id')
  // in the request language (was always Vietnamese, P5d D-P5d-4)
  @ResponseMessage(ENTITY_MESSAGE.UPDATE_SUCCESS)
  update(@Param('id') id: number, @Body() body: { geminiConfigId: number }) {
    return this.geminiConfigService.updateServiceConfig(Number(id), body.geminiConfigId)
  }

  @Patch(':id/toggle')
  toggle(@Param('id') id: number, @Body() body: { isActive: boolean }) {
    return this.geminiConfigService.toggleServiceConfig(Number(id), !!body.isActive)
  }

  @Delete(':id')
  @ZodSerializerDto(MessageResDTO)
  async delete(@Param('id') id: number) {
    await this.geminiConfigService.deleteServiceConfig(Number(id))
    return { statusCode: 200, data: null, message: 'DELETE_SUCCESS' }
  }
}
