import { Module } from '@nestjs/common'
import { GeminiConfigController } from './gemini-config.controller'
import { GeminiServiceConfigController } from './ConfigService/gemini-service-config.controller'
import { GeminiConfigRepo, GeminiPresetRepo } from './gemini-config.repo'
import { GeminiConfigService } from './gemini-config.service'
import { SchemaIntrospectService } from './schema-introspect.service'

@Module({
  controllers: [GeminiConfigController, GeminiServiceConfigController],
  providers: [
    GeminiConfigService,
    GeminiConfigRepo,
    GeminiPresetRepo,
    SchemaIntrospectService
  ],
  exports: [
    GeminiConfigService,
    GeminiConfigRepo,
    GeminiPresetRepo,
    SchemaIntrospectService
  ]
})
export class GeminiConfigModule {}
