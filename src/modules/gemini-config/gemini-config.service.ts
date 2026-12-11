import { GEMINI_PRESETS, getPresetByKey } from '@/modules/gemini/config/gemini-presets'
import { PaginationQuery } from '@/shared/models/request.model'
import { Injectable } from '@nestjs/common'
import { GeminiConfigType as PrismaGeminiConfigType } from '@prisma/client'
import { NotFoundRecordException } from '@/shared/error'
import { isNotFoundPrismaError, isUniqueConstraintPrismaError } from '@/shared/helpers'
import {
  GeminiConfigAlreadyExistsException,
  GeminiServiceConfigAlreadyExistsException
} from './dto/gemini-config.error'
import {
  CreateGeminiConfigBody,
  CreateServiceConfigBody,
  UpdateGeminiConfigBody
} from './dto/gemini-config.zod-dto'
import { GeminiConfigRepo, GeminiPresetRepo } from './gemini-config.repo'

@Injectable()
export class GeminiConfigService {
  constructor(
    private geminiConfigRepo: GeminiConfigRepo,
    private readonly geminiPresetRepo: GeminiPresetRepo
  ) {}

  async list(pagination: PaginationQuery) {
    const data = await this.geminiConfigRepo.list(pagination)
    return data
  }

  async findById(id: number) {
    const geminiConfig = await this.geminiConfigRepo.findById(id)
    if (!geminiConfig) {
      throw new NotFoundRecordException()
    }
    return geminiConfig
  }

  // removed legacy findByConfigType; use service-config mapping APIs instead

  async create({
    data,
    createdById
  }: {
    data: CreateGeminiConfigBody
    createdById: number
  }) {
    try {
      if (
        data.geminiConfigModelId &&
        !(await this.geminiConfigRepo.existsConfigModel(data.geminiConfigModelId))
      ) {
        throw new NotFoundRecordException()
      }
      const geminiConfig = await this.geminiConfigRepo.create({
        createdById,
        data
      })
      return geminiConfig
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw new GeminiConfigAlreadyExistsException()
      }
      throw error
    }
  }

  async update({
    id,
    data,
    updatedById
  }: {
    id: number
    data: UpdateGeminiConfigBody
    updatedById: number
  }) {
    try {
      if (
        data.geminiConfigModelId &&
        !(await this.geminiConfigRepo.existsConfigModel(data.geminiConfigModelId))
      ) {
        throw new NotFoundRecordException()
      }
      const updatedGeminiConfig = await this.geminiConfigRepo.update({
        id,
        updatedById,
        data
      })
      return updatedGeminiConfig
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      if (isUniqueConstraintPrismaError(error)) {
        throw new GeminiConfigAlreadyExistsException()
      }
      throw error
    }
  }

  async delete({ id, deletedById }: { id: number; deletedById: number }) {
    try {
      await this.geminiConfigRepo.delete({
        id,
        deletedById
      })
      return null
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      throw error
    }
  }

  // removed legacy seedDefaultConfigs; configs are created explicitly with geminiConfigModelId

  async listModels() {
    const data = await this.geminiConfigRepo.listModels()
    return data
  }

  async seedDefaultModels() {
    const data = await this.geminiConfigRepo.seedDefaultModels()
    return data
  }

  // GeminiConfigModel CRUD
  async listConfigModels(pagination: PaginationQuery) {
    const data = await this.geminiConfigRepo.listConfigModels(pagination)
    return data
  }

  async findConfigModelById(id: number) {
    const item = await this.geminiConfigRepo.findConfigModelById(id)
    if (!item) throw new NotFoundRecordException()
    return item
  }

  async createConfigModel({ data, createdById }: { data: any; createdById: number }) {
    try {
      const created = await this.geminiConfigRepo.createConfigModel({ data, createdById })
      return created
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw new GeminiConfigAlreadyExistsException()
      }
      throw error
    }
  }

  async updateConfigModel({
    id,
    data,
    updatedById
  }: {
    id: number
    data: any
    updatedById: number
  }) {
    try {
      const updated = await this.geminiConfigRepo.updateConfigModel({
        id,
        data,
        updatedById
      })
      return updated
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw new NotFoundRecordException()
      if (isUniqueConstraintPrismaError(error))
        throw new GeminiConfigAlreadyExistsException()
      throw error
    }
  }

  async updateConfigModelPolicy({
    id,
    policy,
    updatedById
  }: {
    id: number
    policy: any
    updatedById: number
  }) {
    try {
      // Fetch existing for merge
      const current = await this.geminiConfigRepo.findConfigModelById(id)
      if (!current) throw new NotFoundRecordException()
      const currentExtra = (current as any)?.extraParams
      const baseExtra =
        currentExtra && typeof currentExtra === 'object' && !Array.isArray(currentExtra)
          ? currentExtra
          : {}
      const nextExtra = { ...(baseExtra as Record<string, any>), policy }
      const updated = await this.geminiConfigRepo.updateConfigModel({
        id,
        data: { extraParams: nextExtra },
        updatedById
      })
      return updated
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw new NotFoundRecordException()
      throw error
    }
  }

  async deleteConfigModel({ id, deletedById }: { id: number; deletedById: number }) {
    try {
      await this.geminiConfigRepo.deleteConfigModel({ id, deletedById })
      return null
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw new NotFoundRecordException()
      throw error
    }
  }

  // GeminiServiceConfig mapping APIs
  async createServiceConfig(data: CreateServiceConfigBody) {
    try {
      return await this.geminiConfigRepo.createServiceConfig(data)
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw new GeminiServiceConfigAlreadyExistsException()
      }
      throw error
    }
  }

  async listServiceConfigs(serviceType?: PrismaGeminiConfigType) {
    return this.geminiConfigRepo.listServiceConfigs(serviceType as any)
  }

  // A missing mapping was a 200 with data null
  async setDefaultServiceConfig(id: number) {
    const updated = await this.geminiConfigRepo.setDefaultServiceConfig(id)
    if (!updated) throw new NotFoundRecordException()
    return updated
  }

  async updateServiceConfig(id: number, geminiConfigId: number) {
    try {
      return await this.geminiConfigRepo.updateServiceConfig(id, geminiConfigId)
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      if (isUniqueConstraintPrismaError(error)) {
        throw new GeminiServiceConfigAlreadyExistsException()
      }
      throw error
    }
  }

  // toggle/delete of a missing mapping were a 500
  async toggleServiceConfig(id: number, isActive: boolean) {
    try {
      return await this.geminiConfigRepo.toggleServiceConfig(id, isActive)
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw new NotFoundRecordException()
      throw error
    }
  }

  async deleteServiceConfig(id: number) {
    try {
      await this.geminiConfigRepo.deleteServiceConfig(id)
      return null
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw new NotFoundRecordException()
      throw error
    }
  }

  async getDefaultConfigForService(serviceType: PrismaGeminiConfigType) {
    return this.geminiConfigRepo.getDefaultConfigForService(serviceType as any)
  }

  // Apply a preset to a GeminiConfigModel (by id)
  async applyPresetToConfigModel({
    id,
    presetKey,
    updatedById
  }: {
    id: number
    presetKey: string
    updatedById: number
  }) {
    const preset = getPresetByKey(presetKey)
    if (!preset) {
      throw new NotFoundRecordException()
    }
    // Upsert preset to DB then link by id
    const upserted = await this.geminiPresetRepo.upsertByKey({
      key: preset.key,
      name: preset.name,
      description: preset.description,
      temperature: preset.config.temperature ?? null,
      topP: preset.config.topP ?? null,
      topK: preset.config.topK ?? null,
      isEnabled: true
    })
    const updated = await this.geminiConfigRepo.updateConfigModel({
      id,
      data: { presetId: upserted.id },
      updatedById
    })
    return { updated, preset: upserted }
  }

  async listPresets() {
    const data = await this.geminiPresetRepo.listPresets()
    return data
  }

  async seedDefaultPresets() {
    for (const p of GEMINI_PRESETS) {
      await this.geminiPresetRepo.upsertByKey({
        key: p.key,
        name: p.name,
        description: p.description,
        temperature: p.config.temperature ?? null,
        topP: p.config.topP ?? null,
        topK: p.config.topK ?? null,
        isEnabled: true
      })
    }
    const data = await this.geminiPresetRepo.listPresets()
    return data
  }
}
