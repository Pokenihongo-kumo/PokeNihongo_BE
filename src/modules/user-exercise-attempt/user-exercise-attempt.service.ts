import { calculateScore } from '@/common/utils/algorithm'
import { pickLabelFromComposite } from '@/common/utils/prase.utils'
import { ExercisesService } from '@/modules/exercises/exercises.service'
import { QuestionBankService } from '@/modules/question-bank/question-bank.service'
import { TranslationHelperService } from '@/modules/translation/translation.helper.service'
import { UserAnswerLogService } from '@/modules/user-answer-log/user-answer-log.service'
import { UserProgressService } from '@/modules/user-progress/user-progress.service'
import { UserCoreService } from '@/modules/user/user-core.service'
import { toPaginationMeta } from '@/shared/utils/pagination'
import { isNotFoundPrismaError } from '@/shared/utils/prisma-errors'
import { HttpException, Injectable, Logger } from '@nestjs/common'
import { ProgressStatus, UserRewardSourceType } from '@prisma/client'
import { RewardGrantResult } from '@/modules/reward/dto/reward.zod-dto'
import { RewardService } from '../reward/reward.service'
import {
  AttemptNotOwnedException,
  ExerciseAttemptAlreadySubmittedException,
  ExerciseAttemptNotInProgressException,
  ExerciseHasNoTestSetException,
  InvalidUserExerciseAttemptDataException,
  LessonBlockedException,
  LessonPrerequisiteNotMetException,
  ReviewInsufficientScoreException,
  UserExerciseAttemptNotFoundException
} from './dto/user-exercise-attempt.error'
import {
  ExerciseCheckCompletion,
  ExerciseQuestions,
  ExerciseReview,
  ExerciseSubmitCompletion,
  GetUserExerciseAttemptListQuery,
  UpdateUserExerciseAttemptBody
} from './dto/user-exercise-attempt.zod-dto'
import { UserExerciseAttemptRepo } from './user-exercise-attempt.repo'

type ReviewAnswer = NonNullable<
  ExerciseReview['testSet']
>['testSetQuestionBanks'][number]['questionBank']['answers'][number]

// An answer label that is an explanation ("<word>" in …) keeps the quoted word
const shortLabel = (text: string) => text.match(/"([^"]+)"/)?.[1]?.trim() ?? text.trim()

@Injectable()
export class UserExerciseAttemptService {
  private readonly logger = new Logger(UserExerciseAttemptService.name)

  constructor(
    private readonly userExerciseAttemptRepository: UserExerciseAttemptRepo,
    private readonly questionBankService: QuestionBankService,
    private readonly userAnswerLogService: UserAnswerLogService,
    private readonly userProgressService: UserProgressService,
    private readonly exercisesService: ExercisesService,
    private readonly userCoreService: UserCoreService,
    private readonly translationHelper: TranslationHelperService,
    private readonly rewardService: RewardService
  ) {}

  private async grantExerciseRewards(
    rewardIds: number[] | undefined | null,
    userId: number,
    options?: { reduceReward?: boolean },
    exerciseId?: number | null
  ) {
    if (!Array.isArray(rewardIds) || rewardIds.length === 0) {
      return null
    }

    const uniqueRewardIds = Array.from(new Set(rewardIds))
    this.logger.log(
      `Granting rewards for exercise: ${exerciseId} for user: ${userId} with rewardIds: ${uniqueRewardIds}`
    )
    return this.rewardService.convertRewardsWithUser(
      uniqueRewardIds,
      userId,
      UserRewardSourceType.EXERCISE,
      {
        reduceReward: options?.reduceReward ?? false
      },
      exerciseId
    )
  }

  async create(userId: number, exerciseId: number) {
    try {
      // The exercise (404 from ExercisesService when missing) and its lesson
      const exercise = await this.exercisesService.findById(exerciseId)
      const targetLessonId = exercise.lessonId

      // A user above the lesson's JLPT level is never blocked
      // (N4 = 4 < N5 = 5: not blocked; N5 = N5: the checks below apply)
      const user = await this.userCoreService.findUnique({ id: userId })
      const userLevelJLPT = user?.levelJLPT ?? null
      const lessonLevelJlpt =
        await this.exercisesService.getLessonLevelJlpt(targetLessonId)
      const shouldSkipBlocking =
        userLevelJLPT !== null &&
        lessonLevelJlpt !== null &&
        userLevelJLPT < lessonLevelJlpt

      // Studying another lesson: only a COMPLETED lesson can be redone
      const currentInProgressLesson =
        await this.userProgressService.getCurrentInProgressLesson(userId)
      if (
        currentInProgressLesson &&
        !shouldSkipBlocking &&
        currentInProgressLesson.lessonId !== targetLessonId
      ) {
        const targetLessonProgress =
          await this.userProgressService.getUserProgressByLesson(userId, targetLessonId)
        if (!targetLessonProgress || targetLessonProgress.status !== 'COMPLETED') {
          throw new LessonBlockedException()
        }
      }

      const userExerciseAttempt = await this.userExerciseAttemptRepository.create({
        userId,
        exerciseId
      })

      // Starting an exercise puts the lesson IN_PROGRESS
      await this.updateUserProgressOnStart(userId, exerciseId)

      return userExerciseAttempt
    } catch (error) {
      throw this.toAttemptError(error)
    }
  }

  async findAll(query: GetUserExerciseAttemptListQuery) {
    const { currentPage, pageSize, userId, exerciseId, status } = query
    const result = await this.userExerciseAttemptRepository.findMany({
      currentPage,
      pageSize,
      userId,
      exerciseId,
      status
    })
    return {
      results: result.items,
      pagination: toPaginationMeta(currentPage, pageSize, result.total)
    }
  }

  async findOne(id: number) {
    const userExerciseAttempt = await this.userExerciseAttemptRepository.findUnique({
      id
    })
    if (!userExerciseAttempt) {
      throw new UserExerciseAttemptNotFoundException()
    }
    return userExerciseAttempt
  }

  // The app continues or skips its own attempt
  async update(id: number, body: UpdateUserExerciseAttemptBody, userId: number) {
    try {
      await this.ownAttempt(id, userId)
      const userExerciseAttempt = await this.userExerciseAttemptRepository.update(
        { id },
        body
      )
      return userExerciseAttempt
    } catch (error) {
      throw this.toAttemptError(error)
    }
  }

  async remove(id: number) {
    try {
      const userExerciseAttempt = await this.userExerciseAttemptRepository.delete({ id })
      return userExerciseAttempt
    } catch (error) {
      throw this.toAttemptError(error)
    }
  }

  // Only reads the result, writes nothing
  async checkExerciseCompletion(
    userExerciseAttemptId: number,
    userId: number
  ): Promise<{
    outcome: 'not-all-answered' | 'all-correct' | 'some-incorrect'
    data: ExerciseCheckCompletion
  }> {
    const { allQuestions, userAnswers, unansweredQuestions } = await this.gradeAttempt(
      userExerciseAttemptId,
      userId
    )

    if (unansweredQuestions.length > 0) {
      return {
        outcome: 'not-all-answered' as const,
        data: {
          isCompleted: false,
          totalQuestions: allQuestions.length,
          answeredQuestions: userAnswers.length,
          unansweredQuestions: unansweredQuestions.length,
          unansweredQuestionIds: unansweredQuestions.map((q) => q.id),
          allCorrect: false,
          status: 'IN_PROGRESS'
        }
      }
    }

    const allCorrect = userAnswers.every((log) => log.isCorrect)
    return {
      outcome: allCorrect ? ('all-correct' as const) : ('some-incorrect' as const),
      data: {
        isCompleted: true,
        totalQuestions: allQuestions.length,
        answeredQuestions: userAnswers.length,
        unansweredQuestions: 0,
        allCorrect,
        status: allCorrect ? 'COMPLETED' : 'FAILED'
      }
    }
  }

  // Grades the attempt and saves the result: every answer right is COMPLETED
  // (rewards, reduced when done before), anything else FAILED
  async submitExerciseCompletion(
    userExerciseAttemptId: number,
    userId: number,
    timeSeconds?: number
  ): Promise<{
    outcome: 'no-answer' | 'incomplete' | 'all-correct' | 'some-incorrect'
    data: ExerciseSubmitCompletion
  }> {
    const { attempt, exercise, allQuestions, userAnswers, unansweredQuestions, score } =
      await this.gradeAttempt(userExerciseAttemptId, userId)
    // Graded once: a finished or abandoned attempt is not graded (nor paid) again
    if (attempt.status !== 'IN_PROGRESS' && attempt.status !== 'NOT_STARTED') {
      throw new ExerciseAttemptAlreadySubmittedException()
    }
    const time = timeSeconds !== undefined ? { time: timeSeconds } : {}

    // Nothing answered, or not everything: FAILED
    if (userAnswers.length === 0 || unansweredQuestions.length > 0) {
      await this.userExerciseAttemptRepository.update(
        { id: userExerciseAttemptId },
        { status: 'FAILED', ...time }
      )
      await this.updateUserProgressOnExerciseCompletion(
        attempt.userId,
        attempt.exerciseId,
        ProgressStatus.FAILED
      )
      const unanswered = userAnswers.length === 0 ? allQuestions : unansweredQuestions
      return {
        outcome:
          userAnswers.length === 0 ? ('no-answer' as const) : ('incomplete' as const),
        data: {
          isCompleted: true,
          totalQuestions: allQuestions.length,
          answeredQuestions: userAnswers.length,
          unansweredQuestions: unanswered.length,
          unansweredQuestionIds: unanswered.map((q) => q.id),
          allCorrect: false,
          status: 'FAILED',
          score,
          rewards: null
        }
      }
    }

    const allCorrect = userAnswers.every((log) => log.isCorrect)
    const newStatus = allCorrect ? 'COMPLETED' : 'FAILED'
    // Read before this attempt is saved as COMPLETED
    const hasCompletedBefore = allCorrect
      ? await this.userExerciseAttemptRepository.hasCompletedAttempt(
          attempt.userId,
          attempt.exerciseId
        )
      : false

    await this.userExerciseAttemptRepository.update(
      { id: userExerciseAttemptId },
      { status: newStatus, ...time }
    )
    this.logger.log(`Updated attempt ${userExerciseAttemptId} to ${newStatus}`)

    let rewardResults: RewardGrantResult | null = null
    if (allCorrect) {
      // A completed exercise keeps the lesson IN_PROGRESS
      await this.updateUserProgressOnExerciseCompletion(
        attempt.userId,
        attempt.exerciseId,
        ProgressStatus.IN_PROGRESS
      )
      rewardResults = await this.grantExerciseRewards(
        exercise.rewardId,
        attempt.userId,
        { reduceReward: hasCompletedBefore },
        attempt.exerciseId
      )
    } else {
      await this.updateUserProgressOnExerciseCompletion(
        attempt.userId,
        attempt.exerciseId,
        ProgressStatus.FAILED
      )
    }

    return {
      outcome: allCorrect ? ('all-correct' as const) : ('some-incorrect' as const),
      data: {
        isCompleted: true,
        totalQuestions: allQuestions.length,
        answeredQuestions: userAnswers.length,
        unansweredQuestions: 0,
        allCorrect,
        status: newStatus,
        score,
        rewards: rewardResults
      }
    }
  }

  async abandon(userExerciseAttemptId: number, userId: number, timeSeconds?: number) {
    const attempt = await this.ownAttempt(userExerciseAttemptId, userId)
    if (attempt.status !== 'IN_PROGRESS') {
      throw new ExerciseAttemptNotInProgressException()
    }
    const updatedAttempt = await this.userExerciseAttemptRepository.update(
      { id: userExerciseAttemptId },
      {
        status: 'ABANDONED',
        ...(timeSeconds !== undefined ? { time: timeSeconds } : {})
      }
    )
    return updatedAttempt
  }

  async getStatus(userExerciseAttemptId: number, userId: number) {
    const attempt = await this.ownAttempt(userExerciseAttemptId, userId)
    return attempt
  }

  // The user's newest attempt of the same exercise as this one
  async getLatestStatus(userExerciseAttemptId: number, userId: number) {
    const baseAttempt = await this.ownAttempt(userExerciseAttemptId, userId)
    const latestAttempt =
      await this.userExerciseAttemptRepository.findLatestByUserAndExercise(
        userId,
        baseAttempt.exerciseId
      )
    return latestAttempt ?? baseAttempt
  }

  async getLatestExerciseAttemptsByLesson(userId: number, lessonId: number) {
    // No skipping ahead: a lesson not started opens only when the one before
    // it was started
    const checkUserProgress = await this.userProgressService.findByUserAndLesson(
      userId,
      lessonId
    )
    if (checkUserProgress.status === 'NOT_STARTED') {
      const previousLessonId =
        await this.userProgressService.getPreviousLessonId(lessonId)
      if (previousLessonId) {
        const prevProgress = await this.userProgressService.getUserProgressByLesson(
          userId,
          previousLessonId
        )
        if (prevProgress && prevProgress.status === 'NOT_STARTED') {
          throw new LessonPrerequisiteNotMetException(previousLessonId, lessonId)
        }
      }
    }

    // One attempt per exercise of the lesson (made NOT_STARTED when missing)
    const result = await this.userExerciseAttemptRepository.findLatestByLessonAndUser(
      userId,
      lessonId
    )
    return result
  }

  // The questions of the attempt's exercise in the user's language. The latest
  // attempt decides which one is used: NOT_STARTED becomes IN_PROGRESS, a
  // finished or skipped one is replaced by a new attempt, an abandoned one is
  // resumed with its chosen answers marked
  async getExerciseAttemptByExerciseId(
    id: number,
    userId: number,
    languageCode: string
  ): Promise<ExerciseQuestions> {
    const baseAttempt = await this.findOne(id)
    if (baseAttempt.userId !== userId) throw new AttemptNotOwnedException()
    const exerciseId = baseAttempt.exerciseId

    // Priority: IN_PROGRESS > ABANDONED > SKIPPED > COMPLETED/FAILED
    const latestAttempt = await this.userExerciseAttemptRepository.findLatestByPriority(
      userId,
      exerciseId
    )
    if (!latestAttempt) throw new UserExerciseAttemptNotFoundException()

    let attempt = latestAttempt
    if (latestAttempt.status === 'NOT_STARTED') {
      attempt = await this.userExerciseAttemptRepository.update(
        { id: latestAttempt.id },
        { status: 'IN_PROGRESS' }
      )
    } else if (['SKIPPED', 'COMPLETED', 'FAILED'].includes(latestAttempt.status)) {
      attempt = await this.create(userId, exerciseId)
    }

    const logs = (await this.userAnswerLogService.findByUserExerciseAttemptId(attempt.id))
      .results
    // Only an abandoned attempt being resumed shows what was chosen
    const chosen = new Set<number>(
      attempt.status === 'ABANDONED' ? logs.map((log) => log.answerId) : []
    )

    const exercise =
      await this.exercisesService.getExercisesByIdHaveQuestionBanks(exerciseId)
    const lang = this.normalizeLang(languageCode)
    const banks = exercise.testSet?.testSetQuestionBanks ?? []
    const testSetQuestionBanks = await Promise.all(
      banks.map(async (item) => ({
        id: item.id,
        questionOrder: item.questionOrder,
        questionBank: {
          id: item.questionBank.id,
          question: await this.questionText(item.questionBank, lang),
          answers: item.questionBank.answers.map((ans) => ({
            id: ans.id,
            answer: pickLabelFromComposite(ans.answerJp || '', lang),
            ...(chosen.has(ans.id) ? { choose: 'choose' as const } : {})
          }))
        }
      }))
    )

    return {
      id: exercise.id,
      exerciseType: exercise.exerciseType,
      isBlocked: exercise.isBlocked,
      testSetId: exercise.testSetId,
      testSet: exercise.testSet
        ? { id: exercise.testSet.id, testSetQuestionBanks }
        : null,
      userExerciseAttemptId: attempt.id,
      totalQuestions: testSetQuestionBanks.length,
      answeredQuestions: logs.length,
      time: Number(attempt.time ?? 0)
    }
  }

  // The answers of a finished (COMPLETED/FAILED) attempt: the right one and a
  // wrong one the user chose, with their explanations. Needs 80% right unless
  // the exercise was completed once; otherwise only the status is returned
  async getExerciseAttemptReview(
    id: number,
    userId: number,
    languageCode: string
  ): Promise<
    | { completed: true; data: ExerciseReview }
    | { completed: false; data: { status: ExerciseReview['status'] } }
  > {
    const attempt = await this.findOne(id)
    if (attempt.userId !== userId) throw new AttemptNotOwnedException()
    if (attempt.status !== 'COMPLETED' && attempt.status !== 'FAILED') {
      return { completed: false, data: { status: attempt.status } }
    }

    const exercise = await this.exercisesService.getExercisesByIdHaveQuestionBanks(
      attempt.exerciseId
    )
    const banks = exercise.testSet?.testSetQuestionBanks ?? []
    const logs = (await this.userAnswerLogService.findByUserExerciseAttemptId(id)).results
    const selectedByQuestion = new Map<number, number>(
      logs.map((log) => [log.questionBankId, log.answerId])
    )

    // Two decimals, to avoid 79.999… for 80%
    const rightCount = logs.filter((log) => log.isCorrect).length
    const percentage =
      banks.length > 0 ? Math.round((rightCount / banks.length) * 10000) / 100 : 0
    const hasCompletedAttempt =
      await this.userExerciseAttemptRepository.hasCompletedAttempt(
        userId,
        attempt.exerciseId
      )
    if (!hasCompletedAttempt && percentage < 80) {
      throw new ReviewInsufficientScoreException()
    }

    const lang = this.normalizeLang(languageCode)
    let answeredCorrect = 0
    let answeredInCorrect = 0
    const testSetQuestionBanks = await Promise.all(
      banks.map(async (item) => {
        const qb = item.questionBank
        const correct = qb.answers.find((a) => a.isCorrect)
        const selectedId = selectedByQuestion.get(qb.id)
        const isCorrect = Boolean(correct && selectedId === correct.id)
        if (selectedId) {
          if (isCorrect) answeredCorrect++
          else answeredInCorrect++
        }
        const answers = await Promise.all(
          qb.answers.map(async (a) => {
            const entry: ReviewAnswer = {
              id: a.id,
              answer: shortLabel(pickLabelFromComposite(a.answerJp || '', lang))
            }
            const type =
              correct && a.id === correct.id
                ? ('correct_answer' as const)
                : selectedId && a.id === selectedId
                  ? ('user_selected_incorrect' as const)
                  : undefined
            if (type) {
              entry.type = type
              entry.explantion = await this.translateOr(a.answerKey, a.answerJp, lang)
            }
            return entry
          })
        )
        return {
          id: item.id,
          questionOrder: item.questionOrder,
          questionBank: {
            id: qb.id,
            question: await this.questionText(qb, lang),
            isCorrect,
            answers
          }
        }
      })
    )

    return {
      completed: true,
      data: {
        id: exercise.id,
        exerciseType: exercise.exerciseType,
        isBlocked: exercise.isBlocked,
        testSetId: exercise.testSetId,
        testSet: exercise.testSet
          ? { id: exercise.testSet.id, testSetQuestionBanks }
          : null,
        totalQuestions: testSetQuestionBanks.length,
        answeredCorrect,
        answeredInCorrect,
        score: calculateScore(answeredCorrect, testSetQuestionBanks.length),
        time: Number(attempt.time ?? 0),
        status: attempt.status
      }
    }
  }

  //#region helpers
  private normalizeLang(languageCode: string) {
    return (languageCode || '').toLowerCase().split('-')[0] || 'vi'
  }

  // A question's text: its translation key (or the .meaning.1 / .question
  // variants), in the language then in vi; the Japanese text when none exists
  private async questionText(
    qb: { questionKey: string | null; questionJp: string | null },
    lang: string
  ) {
    if (qb.questionKey) {
      const key = qb.questionKey
      const candidates = [
        key,
        key.endsWith('.meaning.1') ? key : `${key}.meaning.1`,
        key.endsWith('.question') ? key : `${key}.question`
      ]
      for (const candidate of candidates) {
        const text = await this.translateOr(candidate, undefined, lang)
        if (text) return text
      }
    }
    return qb.questionJp || ''
  }

  // The translation of key in lang, then in vi, else the fallback text
  private async translateOr(
    key: string | null | undefined,
    fallback: string | null | undefined,
    lang: string
  ) {
    if (key) {
      const text =
        (await this.translationHelper.getTranslation(key, lang)) ||
        (await this.translationHelper.getTranslation(key, 'vi'))
      if (text) return text
    }
    return fallback || ''
  }

  // The attempt, when it is the user's
  private async ownAttempt(id: number, userId: number) {
    const attempt = await this.userExerciseAttemptRepository.findById(id)
    if (!attempt) throw new UserExerciseAttemptNotFoundException()
    if (attempt.userId !== userId) throw new AttemptNotOwnedException()
    return attempt
  }

  // The questions of the attempt's exercise against the user's answers
  private async gradeAttempt(userExerciseAttemptId: number, userId: number) {
    const attempt = await this.ownAttempt(userExerciseAttemptId, userId)
    const exercise = await this.exercisesService.findById(attempt.exerciseId)
    if (!exercise.testSetId) throw new ExerciseHasNoTestSetException()
    const questionsResult = await this.questionBankService.findByTestSetId(
      exercise.testSetId
    )
    const allQuestions = questionsResult.results
    const answerLogsResult =
      await this.userAnswerLogService.findByUserExerciseAttemptId(userExerciseAttemptId)
    const userAnswers = answerLogsResult.results
    const answeredQuestionIds = new Set(userAnswers.map((log) => log.questionBankId))
    const unansweredQuestions = allQuestions.filter((q) => !answeredQuestionIds.has(q.id))
    const correctAnswers = userAnswers.filter((log) => log.isCorrect).length
    const score =
      allQuestions.length > 0
        ? Math.round((correctAnswers / allQuestions.length) * 100)
        : 0
    return { attempt, exercise, allQuestions, userAnswers, unansweredQuestions, score }
  }

  private toAttemptError(error: unknown): HttpException {
    if (error instanceof HttpException) return error
    this.logger.error(
      'Exercise attempt request failed',
      error instanceof Error ? error.stack : error
    )
    if (isNotFoundPrismaError(error)) return new UserExerciseAttemptNotFoundException()
    return new InvalidUserExerciseAttemptDataException()
  }

  // Update UserProgress khi hoàn thành exercise
  // Cập nhật UserProgress dựa trên kết quả tính toán progressPercentage và status
  private async updateUserProgressOnExerciseCompletion(
    userId: number,
    exerciseId: number,
    progressStatus: ProgressStatus
  ) {
    try {
      this.logger.log(
        `Updating user progress for exercise: ${exerciseId} for user: ${userId} with status: ${progressStatus}`
      )

      // 1. Lấy thông tin Exercise để biết lessonId
      const exercise = await this.exercisesService.findById(exerciseId)
      if (!exercise) {
        this.logger.warn(`Exercise ${exerciseId} not found`)
        return
      }

      const lessonId = exercise.lessonId
      this.logger.log(`Exercise ${exerciseId} belongs to lesson ${lessonId}`)

      // 2. Lấy tất cả exercises của lesson này
      const lessonExercises = await this.exercisesService.findByLessonId(lessonId)
      const totalExercises = lessonExercises.length
      this.logger.log(`Lesson ${lessonId} has ${totalExercises} exercises`)

      // 3. Đếm số exercises riêng biệt đã COMPLETED của user trong lesson này
      // Chỉ đếm số exercises khác nhau, không đếm số lần làm lại
      const completedExerciseIds =
        await this.userExerciseAttemptRepository.findCompletedExercisesByLesson(
          userId,
          lessonId
        )
      const completedCount = completedExerciseIds.length
      this.logger.log(
        `User ${userId} has completed ${completedCount}/${totalExercises} unique exercises in lesson ${lessonId}`
      )

      // 4. Tính phần trăm hoàn thành
      const progressPercentage = Math.round((completedCount / totalExercises) * 100)
      this.logger.log(`Calculated progress percentage: ${progressPercentage}%`)

      // 5. Cập nhật UserProgress với status tương ứng
      await this.userProgressService.updateProgressByLesson(
        userId,
        lessonId,
        progressPercentage,
        progressStatus
      )

      this.logger.log(
        `Updated user progress for lesson ${lessonId}: ${progressPercentage}% with status ${progressStatus}`
      )
    } catch (error) {
      this.logger.error('Error updating user progress on exercise completion:', error)
      // Không throw error để không ảnh hưởng đến flow chính
    }
  }

  private async updateUserProgressOnStart(userId: number, exerciseId: number) {
    try {
      this.logger.log(
        `Updating user progress on start for exercise: ${exerciseId} for user: ${userId}`
      )

      // 1. Lấy thông tin Exercise để biết lessonId
      const exercise = await this.exercisesService.findById(exerciseId)
      if (!exercise) {
        this.logger.warn(`Exercise ${exerciseId} not found`)
        return
      }

      const lessonId = exercise.lessonId
      this.logger.log(`Exercise ${exerciseId} belongs to lesson ${lessonId}`)

      // 2. Cập nhật UserProgress status thành IN_PROGRESS
      await this.userProgressService.updateProgressByLesson(
        userId,
        lessonId,
        0,
        ProgressStatus.IN_PROGRESS
      )

      this.logger.log(
        `Updated UserProgress for user ${userId}, lesson ${lessonId} to IN_PROGRESS`
      )
    } catch (error) {
      this.logger.error('Error updating user progress on start:', error)
      // Không throw error để không ảnh hưởng đến flow chính
    }
  }
  //#endregion

  // ---- For other modules (module-boundary plan B8) ----
  // Same arguments and results as the repo methods.

  findCompletedExercisesByLesson(
    ...args: Parameters<UserExerciseAttemptRepo['findCompletedExercisesByLesson']>
  ) {
    return this.userExerciseAttemptRepository.findCompletedExercisesByLesson(...args)
  }
}
