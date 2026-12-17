import { NotFoundRecordException } from '@/shared/error'
import {
  isForeignKeyConstraintPrismaError,
  isNotFoundPrismaError
} from '@/shared/helpers'
import { PaginationQuery } from '@/shared/models/request.model'
import { Injectable } from '@nestjs/common'
import { GachaRollHistoryNotFoundException } from './dto/gacha-roll-history.error'
import {
  CreateGachaRollHistoryBody,
  UpdateGachaRollHistoryBody
} from './dto/gacha-roll-history.zod-dto'
import { GachaRollHistoryRepo } from './gacha-roll-history.repo'

@Injectable()
export class GachaRollHistoryService {
  constructor(private gachaRollHistoryRepo: GachaRollHistoryRepo) {}

  async list(pagination: PaginationQuery) {
    const data = await this.gachaRollHistoryRepo.list(pagination)
    return data
  }

  // Helper method to calculate weaknesses for a Pokemon (copied from PokemonService)
  async findById(id: number) {
    const gachaRollHistory = await this.gachaRollHistoryRepo.findById(id)
    if (!gachaRollHistory) {
      throw new GachaRollHistoryNotFoundException()
    }

    return gachaRollHistory
  }

  async getGachasHisByUser(userId: number, query: PaginationQuery) {
    const gachaRollHistory = await this.gachaRollHistoryRepo.findListGachaHisByUserId(
      userId,
      query
    )
    if (!gachaRollHistory) {
      throw new GachaRollHistoryNotFoundException()
    }
    return gachaRollHistory
  }

  async create({ userId, data }: { userId: number; data: CreateGachaRollHistoryBody }) {
    try {
      // check coi co truyen userId ko, neu ko thi lay cua created_by
      data.userId = data.userId || userId

      const result = await this.gachaRollHistoryRepo.create({
        createdById: userId,
        data: {
          ...data
        }
      })
      return result
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      if (isForeignKeyConstraintPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      throw error
    }
  }

  async update({
    id,
    data,
    userId
  }: {
    id: number
    data: UpdateGachaRollHistoryBody
    userId?: number
  }) {
    try {
      //check coi thang user nay co pity nao dang pending ko, co thi ko dc tao them
      const existingPity = await this.gachaRollHistoryRepo.findById(id)
      if (!existingPity) {
        throw new GachaRollHistoryNotFoundException()
      }

      const gachaRollHistory = await this.gachaRollHistoryRepo.update({
        id,
        data: data,
        updatedById: userId
      })
      return gachaRollHistory
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new GachaRollHistoryNotFoundException()
      }

      if (isForeignKeyConstraintPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      throw error
    }
  }

  async delete({ id, userId: _userId }: { id: number; userId?: number }) {
    try {
      const existGachaRollHistory = await this.gachaRollHistoryRepo.findById(id)
      if (!existGachaRollHistory) {
        throw new GachaRollHistoryNotFoundException()
      }

      await this.gachaRollHistoryRepo.delete(id)
      return
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new GachaRollHistoryNotFoundException()
      }
      throw error
    }
  }

  // ---- For other modules (module-boundary plan B8) ----
  // Same arguments and results as the repo methods.

  // The repo's create (the service's own create answers the HTTP route)
  createRollHistory(...args: Parameters<GachaRollHistoryRepo['create']>) {
    return this.gachaRollHistoryRepo.create(...args)
  }
}
