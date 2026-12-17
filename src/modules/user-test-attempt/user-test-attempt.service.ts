import { TestService } from '@/modules/test/test.service'
import { TranslationHelperService } from '@/modules/translation/translation.helper.service'
import { UserTestAnswerLogService } from '@/modules/user-test-answer-log/user-test-answer-log.service'
import { UserTestService } from '@/modules/user-test/user-test.service'
import { toPaginationMeta } from '@/shared/utils/pagination'
import { isNotFoundPrismaError } from '@/shared/utils/prisma-errors'
import { HttpException, Injectable, Logger } from '@nestjs/common'
import {
  AttemptNotOwnedException,
  InvalidUserTestAttemptDataException,
  TestAttemptNotInProgressException,
  TestHasNoTestSetException,
  TestNotFoundException,
  TestOutOfLimitException,
  UserTestAttemptNotFoundException,
  UserTestNotFoundException
} from './dto/user-test-attempt.error'
import {
  GetUserTestAttemptListQuery,
  TestQuestions,
  UpdateUserTestAttemptBody
} from './dto/user-test-attempt.zod-dto'
import { PlacementEvaluationService } from './placement-evaluation.service'
import { TestAttemptGradingService } from './test-attempt-grading.service'
import { TestAttemptReviewService } from './test-attempt-review.service'
import {
  answerLabel,
  normalizeLang,
  oneLanguage,
  questionText
} from './test-attempt-text'
import { UserTestAttemptRepo } from './user-test-attempt.repo'

export type { TestCompletionOutcome } from './test-attempt-grading.service'

// An IN_PROGRESS attempt untouched for longer is abandoned when the test is
// opened again
const ATTEMPT_RESUME_MS = 60 * 60 * 1000

@Injectable()
export class UserTestAttemptService {
  private readonly logger = new Logger(UserTestAttemptService.name)

  constructor(
    private readonly userTestAttemptRepository: UserTestAttemptRepo,
    private readonly userTestService: UserTestService,
    private readonly userTestAnswerLogService: UserTestAnswerLogService,
    private readonly testService: TestService,
    private readonly translationHelper: TranslationHelperService,
    private readonly grading: TestAttemptGradingService,
    private readonly review: TestAttemptReviewService,
    private readonly placement: PlacementEvaluationService
  ) {}

  async create(userId: number, testId: number) {
    try {
      // 1. Lấy thông tin Test
      const testRes = await this.testService.findOne(testId, 'vi')
      if (!testRes) {
        throw new TestNotFoundException()
      }

      const userTestAttempt = await this.userTestAttemptRepository.create({
        userId: userId,
        testId: testId
      })

      return userTestAttempt
    } catch (error) {
      throw this.toAttemptError(error)
    }
  }

  async findAll(query: GetUserTestAttemptListQuery) {
    const { currentPage, pageSize, userId, testId, status } = query

    const result = await this.userTestAttemptRepository.findMany({
      currentPage,
      pageSize,
      userId,
      testId,
      status
    })

    return {
      results: result.items,
      pagination: toPaginationMeta(currentPage, pageSize, result.total)
    }
  }

  async findOne(id: number) {
    const userTestAttempt = await this.userTestAttemptRepository.findUnique({
      id: id
    })

    if (!userTestAttempt) {
      throw new UserTestAttemptNotFoundException()
    }

    return userTestAttempt
  }

  async update(id: number, body: UpdateUserTestAttemptBody) {
    try {
      const userTestAttempt = await this.userTestAttemptRepository.update({ id }, body)
      return userTestAttempt
    } catch (error) {
      throw this.toAttemptError(error)
    }
  }

  // The app deletes its own attempt
  async remove(id: number, userId: number) {
    try {
      await this.ownAttempt(id, userId)
      const userTestAttempt = await this.userTestAttemptRepository.delete({ id })
      return userTestAttempt
    } catch (error) {
      throw this.toAttemptError(error)
    }
  }

  async abandon(userTestAttemptId: number, userId: number, timeSeconds?: number) {
    try {
      this.logger.log(
        `Abandoning user test attempt: ${userTestAttemptId} for user: ${userId}`
      )

      // 1. Lấy thông tin UserTestAttempt
      const attempt = await this.userTestAttemptRepository.findById(userTestAttemptId)
      if (!attempt) {
        throw new UserTestAttemptNotFoundException()
      }

      // 2. Kiểm tra xem attempt có thuộc về user này không
      if (attempt.userId !== userId) {
        throw new AttemptNotOwnedException()
      }

      // 3. Kiểm tra xem attempt có đang IN_PROGRESS không
      if (attempt.status !== 'IN_PROGRESS') {
        throw new TestAttemptNotInProgressException()
      }

      // 4. Update status thành ABANDONED
      const updatedAttempt = await this.userTestAttemptRepository.update(
        { id: userTestAttemptId },
        {
          status: 'ABANDONED',
          ...(timeSeconds !== undefined ? { time: timeSeconds } : {})
        }
      )

      this.logger.log(`Updated attempt ${userTestAttemptId} to ABANDONED`)

      return updatedAttempt
    } catch (error) {
      this.logger.error('Error abandoning test attempt:', error)
      throw error
    }
  }

  async getStatus(userTestAttemptId: number, userId: number) {
    try {
      this.logger.log(
        `Getting status for user test attempt: ${userTestAttemptId} for user: ${userId}`
      )

      // 1. Lấy thông tin UserTestAttempt
      const attempt = await this.userTestAttemptRepository.findById(userTestAttemptId)
      if (!attempt) {
        throw new UserTestAttemptNotFoundException()
      }

      // 2. Kiểm tra xem attempt có thuộc về user này không
      if (attempt.userId !== userId) {
        throw new AttemptNotOwnedException()
      }

      return attempt
    } catch (error) {
      this.logger.error('Error getting test attempt status:', error)
      throw error
    }
  }

  // Opens a test: reuses the IN_PROGRESS attempt touched within the hour,
  // otherwise abandons it and starts a new one (each new attempt uses one of
  // the user test's tries); returns every question with the answer picked
  async getTestAttemptByTestId(
    testId: number,
    userId: number,
    languageCode: string
  ): Promise<TestQuestions> {
    const lang = normalizeLang(languageCode)
    const userTest = await this.userTestService.findByUserAndTest(userId, testId)
    if (!userTest) throw new UserTestNotFoundException()
    // null and 0 mean unlimited
    if (userTest.limit !== null && userTest.limit !== undefined && userTest.limit < 0) {
      throw new TestOutOfLimitException()
    }

    const attempt = await this.openAttempt(userId, testId)
    const testRes = await this.testService.findOne(testId, languageCode)
    const test = await this.testService.findWithTestSetsAndQuestions(testId)
    if (!test || !test.testTestSets || test.testTestSets.length === 0) {
      throw new TestHasNoTestSetException()
    }

    const logs = (await this.userTestAnswerLogService.findByUserTestAttemptId(attempt.id))
      .results
    const selectedByQuestion = new Map(logs.map((l) => [l.questionBankId, l.answerId]))
    let totalQuestions = 0
    const testSets: TestQuestions['testSets'] = []
    for (const { testSet } of test.testTestSets) {
      const testSetQuestionBanks = await Promise.all(
        testSet.testSetQuestionBanks.map(async (link) => {
          const qb = link.questionBank
          totalQuestions++
          return {
            id: link.id,
            questionOrder: link.questionOrder,
            questionBank: {
              id: qb.id,
              question: await questionText(this.translationHelper, qb, lang),
              questionType: qb.questionType,
              audioUrl: qb.audioUrl,
              pronunciation: qb.pronunciation,
              answers: qb.answers.map((a) => ({
                id: a.id,
                answer: answerLabel(a.answerJp, lang)
              })),
              selectedAnswerId: selectedByQuestion.get(qb.id) || undefined
            }
          }
        })
      )
      testSets.push({
        id: testSet.id,
        name: testSet.name,
        description: testSet.description,
        content: testSet.content,
        audioUrl: testSet.audioUrl,
        testType: testSet.testType,
        testSetQuestionBanks
      })
    }

    return {
      id: test.id,
      name: oneLanguage(testRes.name) ?? '',
      description: oneLanguage(testRes.description),
      testType: test.testType,
      testSets,
      userTestAttemptId: attempt.id,
      totalQuestions,
      answeredQuestions: logs.length,
      time: Number(attempt.time ?? 0)
    }
  }

  // The IN_PROGRESS attempt if touched within the hour (touched again),
  // otherwise a new one
  private async openAttempt(userId: number, testId: number) {
    const inProgress = await this.userTestAttemptRepository.findLatestInProgress(
      userId,
      testId
    )
    if (inProgress) {
      const now = new Date()
      const lastTouched = inProgress.updatedAt || inProgress.createdAt
      if (now.getTime() - lastTouched.getTime() <= ATTEMPT_RESUME_MS) {
        await this.userTestAttemptRepository.touch(inProgress.id, now)
        const attempt = await this.userTestAttemptRepository.findById(inProgress.id)
        if (!attempt) throw new UserTestAttemptNotFoundException()
        return attempt
      }
      this.logger.log(`Attempt ${inProgress.id} is older than an hour, abandoning it`)
      await this.userTestAttemptRepository.markAbandoned(inProgress.id)
    }
    await this.userTestService.decrementLimit(userId, testId)
    return this.create(userId, testId)
  }

  // ---- moved out (phase 6 X3); the controller still calls these ----

  checkTestCompletion(
    ...args: Parameters<TestAttemptGradingService['checkTestCompletion']>
  ) {
    return this.grading.checkTestCompletion(...args)
  }

  submitTestCompletion(
    ...args: Parameters<TestAttemptGradingService['submitTestCompletion']>
  ) {
    return this.grading.submitTestCompletion(...args)
  }

  getTestAttemptReview(
    ...args: Parameters<TestAttemptReviewService['getTestAttemptReview']>
  ) {
    return this.review.getTestAttemptReview(...args)
  }

  getLessonTestAttemptReview(
    ...args: Parameters<TestAttemptReviewService['getLessonTestAttemptReview']>
  ) {
    return this.review.getLessonTestAttemptReview(...args)
  }

  submitPlacementTestCompletion(
    ...args: Parameters<PlacementEvaluationService['submitPlacementTestCompletion']>
  ) {
    return this.placement.submitPlacementTestCompletion(...args)
  }

  //#region helpers
  // The attempt, when it is the user's
  private async ownAttempt(id: number, userId: number) {
    const attempt = await this.userTestAttemptRepository.findById(id)
    if (!attempt) throw new UserTestAttemptNotFoundException()
    if (attempt.userId !== userId) throw new AttemptNotOwnedException()
    return attempt
  }

  private toAttemptError(error: unknown): HttpException {
    if (error instanceof HttpException) return error
    this.logger.error(
      'Test attempt request failed',
      error instanceof Error ? error.stack : error
    )
    if (isNotFoundPrismaError(error)) return new UserTestAttemptNotFoundException()
    return new InvalidUserTestAttemptDataException()
  }
  //#endregion
}
