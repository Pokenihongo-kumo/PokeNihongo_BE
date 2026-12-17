import { AppModule } from '@/app.module'
import { HashingService } from '@/shared/services/hashing.service'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { TestStatus } from '@prisma/client'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import {
  loginAsTestAdmin,
  TEST_ADMIN,
  TEST_USER_AGENT,
  TestRoute
} from '../support/test-admin'

// Phase 7 Z2c-3b, part 2: every grading branch of user-test-attempt. A learner
// made here takes three tests:
// - a QUIZ_TEST with 2 questions: nothing answered, not all answered, some
//   wrong, all right, submitted again, abandoned, someone else's attempt
// - a LESSON_REVIEW of a lesson with an EXP and a POKE_COINS reward, 10
//   questions: fewer than 10 answers, passed (>= 80%, rewards, then again),
//   failed, the lesson review route
// - a PLACEMENT_TEST_DONE with 3 N5 and 3 N4 questions: the evaluated level
// The learner takes its attempts, wallets, ledger, reward history and progress
// with it. Errors in vi and en. Everything created is removed afterwards.
describe('Test grading 3b contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let adminToken: string
  let token: string
  const LEARNER = { email: 'contract-test-grading@example.test', password: 'Learner#123' }
  type Question = { id: number; right: number; wrong: number }
  const created = {
    languages: [] as number[],
    learner: 0,
    category: 0,
    lesson: 0,
    tests: {} as Record<'quiz' | 'review' | 'placement', number>,
    testSets: [] as number[],
    questions: {} as Record<'quiz' | 'review' | 'placement', Question[]>,
    rewards: [] as number[]
  }

  const agent = (lang: string, bearer: string) =>
    request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', lang)
      .auth(bearer, { type: 'bearer' })
  const http = (lang = 'vi') => agent(lang, token)
  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(res.body)
  })
  const both = async (send: (lang: string) => request.Test) => ({
    vi: capture(await send('vi')),
    en: capture(await send('en'))
  })
  // Opens the test: reuses the IN_PROGRESS attempt or makes a new one
  const open = async (test: number) => {
    const res = await http().get(`/user-test-attempt/test/${test}`)
    return { res, id: res.body.data?.userTestAttemptId as number }
  }
  const answer = (attemptId: number, q: Question, right: boolean) =>
    http()
      .post('/user-test-answer-log/upsert')
      .send({
        userTestAttemptId: attemptId,
        questionBankId: q.id,
        answerId: right ? q.right : q.wrong
      })
  const balances = async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: created.learner } })
    const wallets = await prisma.wallet.findMany({
      where: { userId: created.learner },
      orderBy: { type: 'asc' }
    })
    const progress = await prisma.userProgress.findFirst({
      where: { userId: created.learner, lessonId: created.lesson }
    })
    return {
      exp: user.exp,
      levelJLPT: user.levelJLPT,
      wallets: wallets.map(({ type, balance }) => ({ type, balance })),
      rewardHistory: await prisma.userRewardHistory.count({
        where: { userId: created.learner }
      }),
      lessonProgress: progress?.status ?? null
    }
  }

  const makeTest = async (
    key: 'quiz' | 'review' | 'placement',
    testType: TestStatus,
    levels: number[]
  ) => {
    const testSet = await prisma.testSet.create({
      data: {
        name: `contract.3b2.${key}`,
        testType: 'VOCABULARY',
        status: 'ACTIVE',
        levelN: 5
      }
    })
    created.testSets.push(testSet.id)
    created.questions[key] = []
    for (const [n, levelN] of levels.entries()) {
      const qb = await prisma.questionBank.create({
        data: { questionJp: `試験${key}${n}`, questionType: 'VOCABULARY', levelN }
      })
      const ids: number[] = []
      for (const isCorrect of [true, false]) {
        ids.push(
          (
            await prisma.answer.create({
              data: {
                answerJp: isCorrect ? `正${n}` : `誤${n}`,
                answerKey: `contract.3b2.${key}.${n}.${isCorrect}`,
                isCorrect,
                questionBankId: qb.id
              }
            })
          ).id
        )
      }
      await prisma.testSetQuestionBank.create({
        data: { testSetId: testSet.id, questionBankId: qb.id, questionOrder: n + 1 }
      })
      created.questions[key].push({ id: qb.id, right: ids[0], wrong: ids[1] })
    }
    const test = await prisma.test.create({
      data: {
        name: `contract.3b2.${key}`,
        testType,
        status: 'ACTIVE',
        levelN: 5,
        limit: 0
      }
    })
    await prisma.testTestSet.create({ data: { testId: test.id, testSetId: testSet.id } })
    await prisma.userTest.create({
      data: { userId: created.learner, testId: test.id, status: 'ACTIVE', limit: 0 }
    })
    created.tests[key] = test.id
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    prisma = app.get(PrismaService)
    for (const [code, name] of [
      ['vi', 'Tiếng Việt'],
      ['en', 'English']
    ]) {
      if (await prisma.languages.findUnique({ where: { code } })) continue
      created.languages.push((await prisma.languages.create({ data: { code, name } })).id)
    }
    const routes: TestRoute[] = [
      { method: 'GET', path: '/user-test-attempt/test/:id' },
      { method: 'POST', path: '/user-test-answer-log/upsert' },
      { method: 'GET', path: '/user-test-attempt/:id/check-completion' },
      { method: 'PUT', path: '/user-test-attempt/:id/submit-completion' },
      { method: 'PUT', path: '/user-test-attempt/:id/placement-test/submit-completion' },
      { method: 'GET', path: '/user-test-attempt/test/:id/review' },
      { method: 'GET', path: '/user-test-attempt/lesson/test/:id/review' },
      { method: 'PUT', path: '/user-test-attempt/:id/abandon' }
    ]
    adminToken = await loginAsTestAdmin(app, routes)
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: TEST_ADMIN.email }
    })
    created.learner = (
      await prisma.user.create({
        data: {
          email: LEARNER.email,
          name: 'Contract Test Learner',
          password: await app.get(HashingService).hash(LEARNER.password),
          roleId: admin.roleId,
          levelId: admin.levelId,
          status: 'ACTIVE'
        }
      })
    ).id
    token = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .set('User-Agent', TEST_USER_AGENT)
        .send(LEARNER)
    ).body.data.accessToken

    await makeTest('quiz', 'QUIZ_TEST', [5, 5])
    await makeTest('review', 'LESSON_REVIEW', Array(10).fill(5))
    await makeTest('placement', 'PLACEMENT_TEST_DONE', [5, 5, 5, 4, 4, 4])

    for (const [rewardTarget, rewardItem] of [
      ['EXP', 20],
      ['POKE_COINS', 10]
    ] as const) {
      created.rewards.push(
        (
          await prisma.reward.create({
            data: {
              nameKey: `reward.contract3b2.${rewardTarget}`,
              rewardType: 'LESSON',
              rewardItem,
              rewardTarget
            }
          })
        ).id
      )
    }
    created.category = (
      await prisma.lessonCategory.create({
        data: { nameKey: 'contract.3b2.category', slug: 'contract-3b2' }
      })
    ).id
    created.lesson = (
      await prisma.lesson.create({
        data: {
          slug: 'contract-3b2',
          titleJp: '復習テスト',
          titleKey: 'contract.3b2.title',
          levelJlpt: 5,
          lessonCategoryId: created.category,
          createdById: admin.id,
          testId: created.tests.review,
          rewardId: created.rewards
        }
      })
    ).id
    await prisma.userProgress.create({
      data: {
        userId: created.learner,
        lessonId: created.lesson,
        status: 'IN_PROGRESS',
        progressPercentage: 0,
        lastAccessedAt: new Date()
      }
    })
  })

  // The learner takes its user tests, attempts, answer logs, progress,
  // wallets, ledger and reward history with it
  afterAll(async () => {
    if (prisma) {
      if (created.learner) {
        await prisma.refreshToken.deleteMany({ where: { userId: created.learner } })
        await prisma.device.deleteMany({ where: { userId: created.learner } })
        await prisma.user.deleteMany({ where: { id: created.learner } })
      }
      await prisma.lesson.deleteMany({ where: { id: created.lesson } })
      await prisma.lessonCategory.deleteMany({ where: { id: created.category } })
      await prisma.test.deleteMany({
        where: { id: { in: Object.values(created.tests) } }
      })
      await prisma.testSet.deleteMany({ where: { id: { in: created.testSets } } })
      await prisma.questionBank.deleteMany({
        where: {
          id: {
            in: Object.values(created.questions)
              .flat()
              .map((q) => q.id)
          }
        }
      })
      await prisma.reward.deleteMany({ where: { id: { in: created.rewards } } })
      await prisma.languages.deleteMany({ where: { id: { in: created.languages } } })
    }
    await app?.close()
  })

  it('quiz: nothing answered, then not all answered', async () => {
    const first = await open(created.tests.quiz)
    const check = await both((l) =>
      http(l).get(`/user-test-attempt/${first.id}/check-completion`)
    )
    const submitNothing = capture(
      await http()
        .put(`/user-test-attempt/${first.id}/submit-completion`)
        .send({ time: 5 })
    )
    const second = await open(created.tests.quiz)
    await answer(second.id, created.questions.quiz[0], true)
    expect({
      open: capture(first.res),
      check,
      submitNothing,
      reviewFailedNothing: await both((l) =>
        http(l).get(`/user-test-attempt/test/${first.id}/review`)
      ),
      checkPartial: await both((l) =>
        http(l).get(`/user-test-attempt/${second.id}/check-completion`)
      ),
      // en is the same attempt submitted a second time
      submitPartial: await both((l) =>
        http(l).put(`/user-test-attempt/${second.id}/submit-completion`).send({ time: 8 })
      )
    }).toMatchSnapshot()
  })

  it('quiz: some wrong, all right, submitted again, review', async () => {
    const wrong = await open(created.tests.quiz)
    await answer(wrong.id, created.questions.quiz[0], true)
    await answer(wrong.id, created.questions.quiz[1], false)
    const checkWrong = await both((l) =>
      http(l).get(`/user-test-attempt/${wrong.id}/check-completion`)
    )
    const submitWrong = capture(
      await http()
        .put(`/user-test-attempt/${wrong.id}/submit-completion`)
        .send({ time: 9 })
    )
    const reviewWrong = await both((l) =>
      http(l).get(`/user-test-attempt/test/${wrong.id}/review`)
    )
    const right = await open(created.tests.quiz)
    await answer(right.id, created.questions.quiz[0], true)
    await answer(right.id, created.questions.quiz[1], true)
    expect({
      checkWrong,
      submitWrong,
      reviewWrong,
      checkRight: await both((l) =>
        http(l).get(`/user-test-attempt/${right.id}/check-completion`)
      ),
      // en is the same attempt submitted a second time
      submitRight: await both((l) =>
        http(l).put(`/user-test-attempt/${right.id}/submit-completion`).send({ time: 11 })
      ),
      reviewRight: capture(
        await http().get(`/user-test-attempt/test/${right.id}/review`)
      ),
      lessonReviewOfQuiz: await both((l) =>
        http(l).get(`/user-test-attempt/lesson/test/${right.id}/review`)
      ),
      balances: await balances()
    }).toMatchSnapshot()
  })

  it('quiz: abandoned, and someone else attempt', async () => {
    const { id } = await open(created.tests.quiz)
    await answer(id, created.questions.quiz[0], true)
    const abandon = capture(
      await http().put(`/user-test-attempt/${id}/abandon`).send({ time: 3 })
    )
    expect({
      abandon,
      reviewAbandoned: await both((l) =>
        http(l).get(`/user-test-attempt/test/${id}/review`)
      ),
      checkAbandoned: await both((l) =>
        http(l).get(`/user-test-attempt/${id}/check-completion`)
      ),
      submitAbandoned: await both((l) =>
        http(l).put(`/user-test-attempt/${id}/submit-completion`).send({})
      ),
      otherUserCheck: await both((l) =>
        agent(l, adminToken).get(`/user-test-attempt/${id}/check-completion`)
      ),
      otherUserSubmit: await both((l) =>
        agent(l, adminToken).put(`/user-test-attempt/${id}/submit-completion`).send({})
      ),
      otherUserReview: await both((l) =>
        agent(l, adminToken).get(`/user-test-attempt/test/${id}/review`)
      )
    }).toMatchSnapshot()
  })

  it('lesson review: too few answers, passed with rewards, again, failed', async () => {
    const qs = created.questions.review
    const pass = await open(created.tests.review)
    await answer(pass.id, qs[0], true)
    const checkFew = await both((l) =>
      http(l).get(`/user-test-attempt/${pass.id}/check-completion`)
    )
    const reviewInProgress = await both((l) =>
      http(l).get(`/user-test-attempt/lesson/test/${pass.id}/review`)
    )
    // 9 right of 10: 90%
    for (const [n, q] of qs.entries()) await answer(pass.id, q, n !== 9)
    const checkTen = await both((l) =>
      http(l).get(`/user-test-attempt/${pass.id}/check-completion`)
    )
    const submitPass = capture(
      await http()
        .put(`/user-test-attempt/${pass.id}/submit-completion`)
        .send({ time: 30 })
    )
    const afterPass = await balances()
    // en is the same attempt submitted a second time
    const submitPassAgain = await both((l) =>
      http(l).put(`/user-test-attempt/${pass.id}/submit-completion`).send({ time: 30 })
    )
    const afterAgain = await balances()
    const fail = await open(created.tests.review)
    // 5 right of 10: 50%
    for (const [n, q] of qs.entries()) await answer(fail.id, q, n < 5)
    expect({
      open: capture(pass.res),
      checkFew,
      reviewInProgress,
      checkTen,
      submitPass,
      afterPass,
      submitPassAgain,
      afterAgain,
      lessonReview: await both((l) =>
        http(l).get(`/user-test-attempt/lesson/test/${pass.id}/review`)
      ),
      submitFail: capture(
        await http()
          .put(`/user-test-attempt/${fail.id}/submit-completion`)
          .send({ time: 40 })
      ),
      lessonReviewFailed: await both((l) =>
        http(l).get(`/user-test-attempt/lesson/test/${fail.id}/review`)
      ),
      afterFail: await balances()
    }).toMatchSnapshot()
  })

  it('placement: the evaluated level', async () => {
    const qs = created.questions.placement
    const { id } = await open(created.tests.placement)
    // every N5 right, one N4 right of 3: N4
    for (const [n, q] of qs.entries()) await answer(id, q, n < 4)
    const submit = await both((l) =>
      http(l)
        .put(`/user-test-attempt/${id}/placement-test/submit-completion`)
        .send({ time: 50 })
    )
    expect({
      submit,
      after: await balances(),
      otherUser: await both((l) =>
        agent(l, adminToken)
          .put(`/user-test-attempt/${id}/placement-test/submit-completion`)
          .send({})
      ),
      notFound: await both((l) =>
        http(l).put('/user-test-attempt/999999/placement-test/submit-completion').send({})
      )
    }).toMatchSnapshot()
  })
})
