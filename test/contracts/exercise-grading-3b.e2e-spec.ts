import { AppModule } from '@/app.module'
import { HashingService } from '@/shared/services/hashing.service'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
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

// Phase 7 Z2c-3b, part 1: every grading branch of user-exercise-attempt —
// nothing answered, not all answered, some wrong, all right with rewards
// (first time, then reduced), abandoned, someone else's attempt. A learner made
// here takes the exercise (2 questions, an EXP and a POKE_COINS reward), so the
// wallet, ledger, reward history and progress the rewards write go with that
// user. Errors in vi and en. Everything created is removed afterwards.
describe('Exercise grading 3b contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let adminToken: string
  let token: string
  let adminId: number
  const LEARNER = {
    email: 'contract-grading-learner@example.test',
    password: 'Learner#123'
  }
  const created = {
    languages: [] as number[],
    learner: 0,
    category: 0,
    lesson: 0,
    testSet: 0,
    exercise: 0,
    questions: [] as number[],
    right: [] as number[],
    wrong: [] as number[],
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
  const start = async () => {
    const res = await http().post(`/user-exercise-attempt/${created.exercise}`)
    const id: number =
      res.body.data?.id ??
      (
        await prisma.userExerciseAttempt.findFirstOrThrow({
          where: { userId: created.learner, exerciseId: created.exercise },
          orderBy: { id: 'desc' }
        })
      ).id
    return { res, id }
  }
  const answer = (attemptId: number, question: number, answerId: number) =>
    http()
      .post('/user-answer-log/upsert')
      .send({ userExerciseAttemptId: attemptId, questionBankId: question, answerId })
  // What the rewards changed: the learner's exp and wallet balances
  const balances = async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: created.learner } })
    const wallets = await prisma.wallet.findMany({
      where: { userId: created.learner },
      orderBy: { type: 'asc' }
    })
    return {
      exp: user.exp,
      wallets: wallets.map(({ type, balance }) => ({ type, balance })),
      rewardHistory: await prisma.userRewardHistory.count({
        where: { userId: created.learner }
      })
    }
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
      { method: 'POST', path: '/user-exercise-attempt/:exerciseId' },
      { method: 'GET', path: '/user-exercise-attempt/:id/check-completion' },
      { method: 'PUT', path: '/user-exercise-attempt/:id/submit-completion' },
      { method: 'GET', path: '/user-exercise-attempt/exercise/:id/review' },
      { method: 'PUT', path: '/user-exercise-attempt/:id/abandon' },
      { method: 'GET', path: '/user-exercise-attempt/:id/status' },
      { method: 'GET', path: '/user-exercise-attempt/:id/latest' },
      { method: 'POST', path: '/user-answer-log/upsert' }
    ]
    adminToken = await loginAsTestAdmin(app, routes)
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: TEST_ADMIN.email }
    })
    adminId = admin.id
    created.learner = (
      await prisma.user.create({
        data: {
          email: LEARNER.email,
          name: 'Contract Learner',
          password: await app.get(HashingService).hash(LEARNER.password),
          roleId: admin.roleId,
          levelId: admin.levelId,
          status: 'ACTIVE'
        }
      })
    ).id
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .set('User-Agent', TEST_USER_AGENT)
      .send(LEARNER)
    token = login.body.data.accessToken

    created.category = (
      await prisma.lessonCategory.create({
        data: { nameKey: 'contract.3b.category', slug: 'contract-3b' }
      })
    ).id
    created.lesson = (
      await prisma.lesson.create({
        data: {
          slug: 'contract-3b',
          titleJp: '採点テスト',
          titleKey: 'contract.3b.title',
          levelJlpt: 5,
          lessonCategoryId: created.category,
          createdById: adminId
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
    created.testSet = (
      await prisma.testSet.create({
        data: { name: 'contract.3b', testType: 'VOCABULARY', status: 'ACTIVE', levelN: 5 }
      })
    ).id
    for (const n of [1, 2]) {
      const question = await prisma.questionBank.create({
        data: { questionJp: `採点問題${n}`, questionType: 'VOCABULARY', levelN: 5 }
      })
      created.questions.push(question.id)
      for (const isCorrect of [true, false]) {
        const ans = await prisma.answer.create({
          data: {
            answerJp: isCorrect ? `正しい${n}` : `違う${n}`,
            answerKey: `contract.3b.q${n}.${isCorrect ? 'right' : 'wrong'}`,
            isCorrect,
            questionBankId: question.id
          }
        })
        ;(isCorrect ? created.right : created.wrong).push(ans.id)
      }
      await prisma.testSetQuestionBank.create({
        data: {
          testSetId: created.testSet,
          questionBankId: question.id,
          questionOrder: n
        }
      })
    }
    for (const [rewardTarget, rewardItem] of [
      ['EXP', 20],
      ['POKE_COINS', 10]
    ] as const) {
      created.rewards.push(
        (
          await prisma.reward.create({
            data: {
              nameKey: `reward.contract3b.${rewardTarget}`,
              rewardType: 'LESSON',
              rewardItem,
              rewardTarget
            }
          })
        ).id
      )
    }
    created.exercise = (
      await prisma.exercises.create({
        data: {
          exerciseType: 'VOCABULARY',
          lessonId: created.lesson,
          testSetId: created.testSet,
          rewardId: created.rewards
        }
      })
    ).id
  })

  // The learner takes its attempts, answer logs, progress, wallets, ledger and
  // reward history with it; attempts also cascade from the lesson
  afterAll(async () => {
    if (prisma) {
      if (created.learner) {
        await prisma.refreshToken.deleteMany({ where: { userId: created.learner } })
        await prisma.device.deleteMany({ where: { userId: created.learner } })
        await prisma.user.deleteMany({ where: { id: created.learner } })
      }
      await prisma.lesson.deleteMany({ where: { id: created.lesson } })
      await prisma.testSet.deleteMany({ where: { id: created.testSet } })
      await prisma.questionBank.deleteMany({ where: { id: { in: created.questions } } })
      await prisma.lessonCategory.deleteMany({ where: { id: created.category } })
      await prisma.reward.deleteMany({ where: { id: { in: created.rewards } } })
      await prisma.languages.deleteMany({ where: { id: { in: created.languages } } })
    }
    await app?.close()
  })

  it('nothing answered: check, submit, review', async () => {
    const { id } = await start()
    expect({
      check: await both((l) =>
        http(l).get(`/user-exercise-attempt/${id}/check-completion`)
      ),
      reviewInProgress: await both((l) =>
        http(l).get(`/user-exercise-attempt/exercise/${id}/review`)
      ),
      submit: capture(
        await http()
          .put(`/user-exercise-attempt/${id}/submit-completion`)
          .send({ time: 5 })
      ),
      status: capture(await http().get(`/user-exercise-attempt/${id}/status`)),
      balances: await balances()
    }).toMatchSnapshot()
  })

  it('not all answered: check, submit', async () => {
    const { id } = await start()
    await answer(id, created.questions[0], created.right[0])
    expect({
      check: await both((l) =>
        http(l).get(`/user-exercise-attempt/${id}/check-completion`)
      ),
      submit: await both((l) =>
        http(l).put(`/user-exercise-attempt/${id}/submit-completion`).send({ time: 8 })
      ),
      balances: await balances()
    }).toMatchSnapshot()
  })

  it('some wrong: check, submit, review', async () => {
    const { id } = await start()
    await answer(id, created.questions[0], created.right[0])
    await answer(id, created.questions[1], created.wrong[1])
    expect({
      check: await both((l) =>
        http(l).get(`/user-exercise-attempt/${id}/check-completion`)
      ),
      submit: capture(
        await http()
          .put(`/user-exercise-attempt/${id}/submit-completion`)
          .send({ time: 12 })
      ),
      review: await both((l) =>
        http(l).get(`/user-exercise-attempt/exercise/${id}/review`)
      ),
      balances: await balances()
    }).toMatchSnapshot()
  })

  it('all right: rewards the first time, reduced the next time', async () => {
    const first = await start()
    await answer(first.id, created.questions[0], created.right[0])
    await answer(first.id, created.questions[1], created.right[1])
    const check = await both((l) =>
      http(l).get(`/user-exercise-attempt/${first.id}/check-completion`)
    )
    const submitFirst = capture(
      await http()
        .put(`/user-exercise-attempt/${first.id}/submit-completion`)
        .send({ time: 20 })
    )
    const afterFirst = await balances()
    const second = await start()
    await answer(second.id, created.questions[0], created.right[0])
    await answer(second.id, created.questions[1], created.right[1])
    const submitAgain = await both((l) =>
      http(l)
        .put(`/user-exercise-attempt/${second.id}/submit-completion`)
        .send({ time: 18 })
    )
    expect({
      check,
      submitFirst,
      afterFirst,
      // en is the same attempt submitted a second time
      submitAgain,
      afterAgain: await balances(),
      review: capture(
        await http().get(`/user-exercise-attempt/exercise/${first.id}/review`)
      ),
      latest: capture(await http().get(`/user-exercise-attempt/${first.id}/latest`))
    }).toMatchSnapshot()
  })

  it('abandoned, and someone else attempt', async () => {
    const { id } = await start()
    await answer(id, created.questions[0], created.right[0])
    const abandon = capture(
      await http().put(`/user-exercise-attempt/${id}/abandon`).send({ time: 3 })
    )
    expect({
      abandon,
      abandonAgain: await both((l) =>
        http(l).put(`/user-exercise-attempt/${id}/abandon`).send({})
      ),
      checkAbandoned: await both((l) =>
        http(l).get(`/user-exercise-attempt/${id}/check-completion`)
      ),
      submitAbandoned: await both((l) =>
        http(l).put(`/user-exercise-attempt/${id}/submit-completion`).send({})
      ),
      reviewAbandoned: await both((l) =>
        http(l).get(`/user-exercise-attempt/exercise/${id}/review`)
      ),
      otherUserCheck: await both((l) =>
        agent(l, adminToken).get(`/user-exercise-attempt/${id}/check-completion`)
      ),
      otherUserSubmit: await both((l) =>
        agent(l, adminToken)
          .put(`/user-exercise-attempt/${id}/submit-completion`)
          .send({})
      ),
      otherUserReview: await both((l) =>
        agent(l, adminToken).get(`/user-exercise-attempt/exercise/${id}/review`)
      ),
      balances: await balances()
    }).toMatchSnapshot()
  })
})
