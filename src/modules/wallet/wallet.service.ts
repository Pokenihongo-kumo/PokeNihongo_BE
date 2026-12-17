import { WalletTransactionType } from '@/common/constants/wallet-transaction.constant'
import { walletType, WalletTypeType } from '@/common/constants/wallet.constant'
import { UserCoreService } from '@/modules/user/user-core.service'
import { CreateWalletTransactionBody } from '@/modules/wallet-transaction/dto/wallet-transaction.zod-dto'
import { WalletTransactionService } from '@/modules/wallet-transaction/wallet-transaction.service'
import { NotFoundRecordException } from '@/shared/error'
import {
  isForeignKeyConstraintPrismaError,
  isNotFoundPrismaError,
  isUniqueConstraintPrismaError
} from '@/shared/helpers'
import { PaginationQuery } from '@/shared/models/request.model'
import { Injectable, Logger } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'
import { WalletAlreadyExistsException } from './dto/wallet.error'
import { CreateWalletBody, UpdateWalletBody } from './dto/wallet.zod-dto'
import { WalletRepo } from './wallet.repo'

// One balance change and the wallet-transaction row that records it
export type WalletMovement = {
  userId: number
  type: WalletTypeType
  amount: number
  createdById?: number | null
} & Pick<CreateWalletTransactionBody, 'purpose' | 'source'> &
  Partial<Pick<CreateWalletTransactionBody, 'referenceId' | 'description'>>

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name)
  constructor(
    private walletRepo: WalletRepo,
    private readonly userCoreService: UserCoreService,
    private readonly walletTransactionService: WalletTransactionService
  ) {}

  // Takes `amount` from the wallet only when the balance covers it (conditional
  // update, safe under concurrent debits) and records the DECREASE in the same
  // transaction. null when there is no wallet or not enough balance: nothing
  // changed, the caller throws its own error (which rolls its transaction back)
  debit(movement: WalletMovement, prismaTx?: PrismaClient) {
    return this.inTransaction(prismaTx, async (tx) => {
      const wallet = await this.walletRepo.minusBalanceToWalletWithTypeUserId(
        { userId: movement.userId, type: movement.type, amount: movement.amount },
        tx
      )
      if (!wallet) return null
      const transaction = await this.record(movement, wallet.id, 'DECREASE', tx)
      return { wallet, transaction }
    })
  }

  // Adds `amount` and records the INCREASE in the same transaction. null when the
  // user has no wallet of this type (nothing changed), unless `createIfMissing`
  // (a refund lands even if the wallet was never created)
  credit(
    movement: WalletMovement,
    prismaTx?: PrismaClient,
    { createIfMissing = false }: { createIfMissing?: boolean } = {}
  ) {
    return this.inTransaction(prismaTx, async (tx) => {
      const balance = {
        userId: movement.userId,
        type: movement.type,
        amount: movement.amount
      }
      const wallet = createIfMissing
        ? await this.walletRepo.creditOrCreate(balance, tx)
        : await this.walletRepo.addBalanceToWalletWithType(balance, tx)
      if (!wallet) return null
      const transaction = await this.record(movement, wallet.id, 'INCREASE', tx)
      return { wallet, transaction }
    })
  }

  private record(
    {
      userId,
      amount,
      createdById,
      purpose,
      referenceId,
      source,
      description
    }: WalletMovement,
    walletId: number,
    type: keyof typeof WalletTransactionType,
    tx: PrismaClient
  ) {
    return this.walletTransactionService.record(
      {
        createdById,
        data: {
          walletId,
          userId,
          purpose,
          referenceId: referenceId ?? null,
          amount,
          type: WalletTransactionType[type],
          source,
          description: description ?? null
        }
      },
      tx
    )
  }

  // The caller's transaction, or a new one so the balance and its record stay together
  private inTransaction<T>(
    prismaTx: PrismaClient | undefined,
    work: (tx: PrismaClient) => Promise<T>
  ) {
    return prismaTx ? work(prismaTx) : this.walletRepo.withTransaction(work)
  }

  // Generate wallets for all users (create missing wallet types per user)
  async generateWalletForAllUsers({
    createdById: _createdById
  }: {
    createdById: number
  }) {
    // We'll paginate through users to avoid loading all users into memory
    const pageSize = 1000
    let currentPage = 1

    while (true) {
      const usersPage = await this.userCoreService.listIdsPage(currentPage, pageSize)

      for (const userId of usersPage.ids) {
        // Reuse existing helper to ensure both wallets
        // generateWalletByUserId is idempotent
        try {
          await this.generateWalletByUserId(userId)
        } catch {
          // ignore per-user errors so the batch continues; collect/logging could be added
          continue
        }
      }

      if (currentPage >= usersPage.totalPage) break
      currentPage++
    }

    return
  }

  async list(pagination: PaginationQuery) {
    const data = await this.walletRepo.list(pagination)
    return data
  }

  async findById(id: number) {
    const wallet = await this.walletRepo.findById(id)
    if (!wallet) {
      throw new NotFoundRecordException()
    }
    return wallet
  }

  async create({ data, createdById }: { data: CreateWalletBody; createdById: number }) {
    try {
      const result = await this.walletRepo.create({
        createdById,
        data
      })
      return result
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw new WalletAlreadyExistsException()
      }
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
    updatedById
  }: {
    id: number
    data: UpdateWalletBody
    updatedById: number
  }) {
    try {
      const wallet = await this.walletRepo.update({
        id,
        updatedById,
        data
      })
      return wallet
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      if (isForeignKeyConstraintPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      if (isUniqueConstraintPrismaError(error)) {
        throw new WalletAlreadyExistsException()
      }
      throw error
    }
  }

  async delete({ id, deletedById }: { id: number; deletedById: number }) {
    try {
      await this.walletRepo.delete({
        id,
        deletedById
      })
      return
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw new NotFoundRecordException()
      }
      throw error
    }
  }

  async generateWalletByUserId(userId: number) {
    const types = [walletType.POKE_COINS, walletType.SPARKLES]

    for (const type of types) {
      try {
        // Use dedicated repo method to check existence
        const existing = await this.walletRepo.findByUserIdAndType(userId, type as any)

        if (existing) continue

        await this.walletRepo.create({
          createdById: userId,
          data: {
            userId,
            type: type as any,
            balance: 0
          }
        })
      } catch (error) {
        // If another process created the wallet concurrently, ignore unique constraint error
        if (isUniqueConstraintPrismaError(error)) {
          continue
        }
        this.logger.error(
          `Wallet ${type} of user ${userId} not created`,
          error instanceof Error ? error.name : 'error'
        )
        throw error
      }
    }
  }

  async getWalletsByUser(userId: number) {
    const wallets = await this.walletRepo.findByUserId(userId)

    return wallets
  }

  // ---- For other modules (module-boundary plan B4) ----
  // Same arguments (a caller's transaction client included) and results as the
  // repo methods, so callers keep their transactions and write order.
  // Balance changes go through debit/credit only (they write the ledger row)

  checkEnoughBalance(...args: Parameters<WalletRepo['checkEnoughBalance']>) {
    return this.walletRepo.checkEnoughBalance(...args)
  }

  findByUserIdAndType(...args: Parameters<WalletRepo['findByUserIdAndType']>) {
    return this.walletRepo.findByUserIdAndType(...args)
  }
}
