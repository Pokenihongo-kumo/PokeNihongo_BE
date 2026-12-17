import { calculateScore } from '@/common/utils/algorithm'
import { TestService } from '@/modules/test/test.service'
import { TranslationHelperService } from '@/modules/translation/translation.helper.service'
import { UserTestAnswerLogService } from '@/modules/user-test-answer-log/user-test-answer-log.service'
import { Injectable, Logger } from '@nestjs/common'
import { TestAttemptStatus } from '@prisma/client'
import {
  AttemptNotOwnedException,
  ReviewInsufficientScoreException,
  TestAttemptHasNoAnswersException,
  TestHasNoTestSetException,
  UserTestAttemptNotFoundException
} from './dto/user-test-attempt.error'
import { TestReview, TestReviewSet } from './dto/user-test-attempt.zod-dto'
import {
  normalizeLang,
  oneLanguage,
  questionText,
  reviewAnswers
} from './test-attempt-text'
import { UserTestAttemptRepo } from './user-test-attempt.repo'

// The review of a finished attempt: each question with the user's answer,
// the right one and the explanations in the request language. Shown only
// for COMPLETED/FAILED attempts with enough score.

// A placement test grades the first answers only
const PLACEMENT_REVIEWED_ANSWERS = 10
// Below this share of right answers the answers stay hidden, unless the
// user has passed the test once
const REVIEW_MIN_PERCENT = 80
const LESSON_REVIEW_SETS = [
  ['VOCABULARY', 'Từ vựng'],
  ['GRAMMAR', 'Ngữ pháp'],
  ['KANJI', 'Kanji']
] as const

type ReviewResult =
  | { completed: true; data: TestReview }
  | {
      completed: false
      data: { status: TestAttemptStatus }
    }

@Injectable()
export class TestAttemptReviewService {
  private readonly logger = new Logger(TestAttemptReviewService.name)

  constructor(
    private readonly userTestAttemptRepository: UserTestAttemptRepo,
    private readonly userTestAnswerLogService: UserTestAnswerLogService,
    private readonly testService: TestService,
    private readonly translationHelper: TranslationHelperService
  ) {}

  async getTestAttemptReview(
    id: number,
    userId: number,
    languageCode: string
  ): Promise<ReviewResult> {
    const attempt = await this.ownAttempt(id, userId)
    const lang = normalizeLang(languageCode)
    if (attempt.status !== 'COMPLETED' && attempt.status !== 'FAILED') {
      return { completed: false, data: { status: attempt.status } }
    }

    const test = await this.testService.findWithTestSetsAndQuestions(attempt.testId)
    if (!test || !test.testTestSets || test.testTestSets.length === 0) {
      throw new TestHasNoTestSetException()
    }
    const isPlacement = test.testType === 'PLACEMENT_TEST_DONE'

    let logs = (await this.userTestAnswerLogService.findByUserTestAttemptId(id)).results
    if (isPlacement) logs = logs.slice(0, PLACEMENT_REVIEWED_ANSWERS)
    const selectedByQuestion = new Map(logs.map((l) => [l.questionBankId, l.answerId]))

    const totalQuestions = isPlacement
      ? logs.length
      : test.testTestSets.reduce(
          (sum, tts) => sum + tts.testSet.testSetQuestionBanks.length,
          0
        )
    await this.assertMayReview(
      userId,
      attempt.testId,
      logs.filter((l) => l.isCorrect).length,
      totalQuestions
    )

    // A placement review shows only the answered questions, in answer order
    const answerOrder = new Map(logs.map((l, index) => [l.questionBankId, index]))
    let answeredCorrect = 0
    let answeredInCorrect = 0
    const testSets: TestReviewSet[] = []
    for (const { testSet } of test.testTestSets) {
      const links = isPlacement
        ? testSet.testSetQuestionBanks
            .filter((link) => answerOrder.has(link.questionBank.id))
            .sort(
              (a, b) =>
                (answerOrder.get(a.questionBank.id) ?? Infinity) -
                (answerOrder.get(b.questionBank.id) ?? Infinity)
            )
        : testSet.testSetQuestionBanks
      const testSetQuestionBanks = await Promise.all(
        links.map(async (link) => {
          const qb = link.questionBank
          const selectedId = selectedByQuestion.get(qb.id)
          const review = await reviewAnswers(
            this.translationHelper,
            qb.answers,
            selectedId,
            lang,
            false
          )
          if (selectedId) {
            if (review.isCorrect) answeredCorrect++
            else answeredInCorrect++
          }
          return {
            id: link.id,
            questionOrder: link.questionOrder,
            questionBank: {
              id: qb.id,
              question: await questionText(this.translationHelper, qb, lang),
              isCorrect: review.isCorrect,
              answers: review.answers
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

    const testRes = await this.testService.findOne(attempt.testId, lang)
    return {
      completed: true,
      data: {
        id: test.id,
        name: oneLanguage(testRes.name) ?? '',
        description: oneLanguage(testRes.description),
        testType: test.testType,
        testSets,
        totalQuestions,
        answeredCorrect,
        answeredInCorrect,
        score: calculateScore(answeredCorrect, totalQuestions),
        time: Number(attempt.time ?? 0),
        status: attempt.status
      }
    }
  }

  // The answer logs grouped by question type (vocabulary, grammar, kanji), in
  // answer order (the logs come oldest first): a lesson review draws its questions, so there are no test
  // sets to follow
  async getLessonTestAttemptReview(
    id: number,
    userId: number,
    languageCode: string
  ): Promise<ReviewResult> {
    const attempt = await this.ownAttempt(id, userId)
    const lang = normalizeLang(languageCode)
    if (attempt.status !== 'COMPLETED' && attempt.status !== 'FAILED') {
      return { completed: false, data: { status: attempt.status } }
    }

    const logs = (await this.userTestAnswerLogService.findByUserTestAttemptId(id)).results
    if (logs.length === 0) throw new TestAttemptHasNoAnswersException()
    const totalQuestions = logs.length
    await this.assertMayReview(
      userId,
      attempt.testId,
      logs.filter((l) => l.isCorrect).length,
      totalQuestions
    )

    const questionBanks = await this.userTestAttemptRepository.findQuestionsWithAnswers([
      ...new Set(logs.map((l) => l.questionBankId))
    ])
    const questionBankById = new Map(questionBanks.map((qb) => [qb.id, qb]))
    const selectedByQuestion = new Map(logs.map((l) => [l.questionBankId, l.answerId]))

    const reviewed = await Promise.all(
      logs.map(async (log) => {
        const qb = questionBankById.get(log.questionBankId)
        if (!qb) return null
        const review = await reviewAnswers(
          this.translationHelper,
          qb.answers,
          selectedByQuestion.get(qb.id),
          lang,
          true
        )
        return {
          questionType: qb.questionType,
          questionBank: {
            id: qb.id,
            question: await questionText(this.translationHelper, qb, lang),
            isCorrect: review.isCorrect,
            answers: review.answers
          }
        }
      })
    )

    let answeredCorrect = 0
    let answeredInCorrect = 0
    const testSets: TestReviewSet[] = []
    for (const [type, name] of LESSON_REVIEW_SETS) {
      const questions = reviewed
        .filter((q) => q !== null)
        .filter((q) => q.questionType === type)
      if (questions.length === 0) continue
      testSets.push({
        id: null,
        name,
        testType: type,
        testSetQuestionBanks: questions.map((q, index) => {
          if (q.questionBank.isCorrect) answeredCorrect++
          else answeredInCorrect++
          return { id: null, questionOrder: index + 1, questionBank: q.questionBank }
        })
      })
    }

    const testRes = await this.testService.findOne(attempt.testId, lang)
    return {
      completed: true,
      data: {
        id: attempt.testId,
        name: oneLanguage(testRes.name) ?? '',
        description: oneLanguage(testRes.description),
        testType: testRes.testType,
        testSets,
        totalQuestions,
        answeredCorrect,
        answeredInCorrect,
        score: calculateScore(answeredCorrect, totalQuestions),
        time: Number(attempt.time ?? 0),
        status: attempt.status
      }
    }
  }

  private async assertMayReview(
    userId: number,
    testId: number,
    correct: number,
    total: number
  ) {
    const percent = total > 0 ? (correct / total) * 100 : 0
    if (percent >= REVIEW_MIN_PERCENT) return
    if (await this.userTestAttemptRepository.hasCompletedAttempt(userId, testId)) return
    throw new ReviewInsufficientScoreException()
  }

  private async ownAttempt(id: number, userId: number) {
    const attempt = await this.userTestAttemptRepository.findUnique({ id })
    if (!attempt) throw new UserTestAttemptNotFoundException()
    if (attempt.userId !== userId) throw new AttemptNotOwnedException()
    return attempt
  }
}
