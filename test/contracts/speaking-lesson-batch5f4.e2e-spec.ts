import { AppModule } from '@/app.module'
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

// Phase 7 Z2c-5f, part 4: modules with no e2e yet — speaking and
// lesson-contents. A question, a lesson and two vocabularies are seeded.
// speaking/evaluate runs with STORAGE_DRIVER=local and SPEECH_DRIVER=fake
// (no cloud call). lesson-contents create/order/bulk delete take plain types
// as body (not validated today). The UserSpeakingAttempt table was dropped by a
// migration; the speaking repo only throws, so no attempt row is ever written. Errors in vi and en. Everything created is
// removed afterwards.
describe('Speaking and lesson content batch 5f-4 contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  let userId: number
  const seed = { question: 0, category: 0, lesson: 0, words: [] as number[] }
  const audio = Buffer.from('fake-m4a-bytes')

  const http = (lang = 'vi') =>
    request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', lang)
      .auth(token, { type: 'bearer' })
  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(res.body)
  })
  const maskIds = <T>(value: T): T =>
    JSON.parse(
      JSON.stringify(value).replace(/"message":"[^"]*"/g, (m) => m.replace(/\d+/g, '#'))
    )
  const both = async (send: (lang: string) => request.Test) => ({
    vi: capture(await send('vi')),
    en: capture(await send('en'))
  })

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    prisma = app.get(PrismaService)
    const routes: TestRoute[] = [
      { method: 'POST', path: '/speaking' },
      { method: 'GET', path: '/speaking' },
      { method: 'GET', path: '/speaking/my-attempts' },
      { method: 'GET', path: '/speaking/statistics' },
      { method: 'GET', path: '/speaking/:id' },
      { method: 'PUT', path: '/speaking/:id' },
      { method: 'DELETE', path: '/speaking/:id' },
      { method: 'POST', path: '/speaking/evaluate' },
      { method: 'POST', path: '/lesson-contents' },
      { method: 'GET', path: '/lesson-contents' },
      { method: 'GET', path: '/lesson-contents/:lessonId' },
      { method: 'PUT', path: '/lesson-contents/order' },
      { method: 'DELETE', path: '/lesson-contents/bulk' },
      { method: 'DELETE', path: '/lesson-contents/:id' }
    ]
    token = await loginAsTestAdmin(app, routes)
    userId = (await prisma.user.findFirstOrThrow({ where: { email: TEST_ADMIN.email } }))
      .id
    seed.question = (
      await prisma.questionBank.create({
        data: {
          questionJp: 'こんにちは',
          questionKey: 'question.contract5f4.speaking',
          questionType: 'SPEAKING',
          levelN: 5
        }
      })
    ).id
    seed.category = (
      await prisma.lessonCategory.create({
        data: { nameKey: 'contract.5f4.category', slug: 'contract-5f4' }
      })
    ).id
    seed.lesson = (
      await prisma.lesson.create({
        data: {
          slug: 'contract-5f4',
          titleJp: '契約テスト',
          titleKey: 'contract.5f4.title',
          levelJlpt: 5,
          lessonCategoryId: seed.category,
          createdById: userId
        }
      })
    ).id
    for (const [wordJp, reading] of [
      ['試験一', 'しけんいち'],
      ['試験二', 'しけんに']
    ]) {
      seed.words.push((await prisma.vocabulary.create({ data: { wordJp, reading } })).id)
    }
  })

  afterAll(async () => {
    if (prisma) {
      await prisma.lessonContents.deleteMany({ where: { lessonId: seed.lesson } })
      await prisma.lesson.deleteMany({ where: { id: seed.lesson } })
      await prisma.lessonCategory.deleteMany({ where: { id: seed.category } })
      await prisma.vocabulary.deleteMany({ where: { id: { in: seed.words } } })
      await prisma.questionBank.deleteMany({ where: { id: seed.question } })
    }
    await app?.close()
  })

  it('speaking: attempts flow, statistics and errors', async () => {
    const body = {
      questionBankId: seed.question,
      userAudioUrl: 'https://example.test/audio.m4a',
      userTranscription: 'こんにちは',
      confidence: 0.9,
      accuracy: 80,
      pronunciation: 75,
      fluency: 70,
      overallScore: 76,
      processingTime: 1200
    }
    const create = await http().post('/speaking').send(body)
    const id = create.body.data?.id
    expect({
      create: capture(create),
      list: capture(await http().get('/speaking').query({ page: '1', limit: '5' })),
      mine: capture(await http().get('/speaking/my-attempts')),
      statistics: capture(await http().get('/speaking/statistics')),
      detail: capture(await http().get(`/speaking/${id}`)),
      update: capture(await http().put(`/speaking/${id}`).send({ overallScore: 90 })),
      invalidBody: await both((l) =>
        http(l)
          .post('/speaking')
          .send({ ...body, userAudioUrl: 'not-a-url', accuracy: 101 })
      ),
      unknownQuestion: await both((l) =>
        http(l)
          .post('/speaking')
          .send({ ...body, questionBankId: 999999 })
      ),
      notFound: await both((l) => http(l).get('/speaking/999999')),
      invalidId: await both((l) => http(l).get('/speaking/abc')),
      updateNotFound: await both((l) =>
        http(l).put('/speaking/999999').send({ overallScore: 1 })
      ),
      delete: capture(await http().delete(`/speaking/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/speaking/${id}`))
    }).toMatchSnapshot()
  })

  it('speaking/evaluate (local storage, fake speech)', async () => {
    expect({
      withAudio: await both((l) =>
        http(l)
          .post('/speaking/evaluate')
          .field('questionBankId', String(seed.question))
          .attach('audio', audio, { filename: 'a.m4a', contentType: 'audio/mp4' })
      ),
      noAudioNoUrl: await both((l) =>
        http(l).post('/speaking/evaluate').field('questionBankId', String(seed.question))
      ),
      badAudioType: await both((l) =>
        http(l)
          .post('/speaking/evaluate')
          .field('questionBankId', String(seed.question))
          .attach('audio', audio, { filename: 'a.png', contentType: 'image/png' })
      ),
      badQuestionId: await both((l) =>
        http(l)
          .post('/speaking/evaluate')
          .field('questionBankId', 'abc')
          .attach('audio', audio, { filename: 'a.m4a', contentType: 'audio/mp4' })
      ),
      unknownQuestion: await both((l) =>
        http(l)
          .post('/speaking/evaluate')
          .field('questionBankId', '999999')
          .attach('audio', audio, { filename: 'a.m4a', contentType: 'audio/mp4' })
      )
    }).toMatchSnapshot()
  })

  it('lesson-contents: add, list, full lesson, order, delete, errors', async () => {
    const add = await http()
      .post('/lesson-contents')
      .send({ lessonId: seed.lesson, contentId: seed.words, contentType: 'VOCABULARY' })
    const rows = await prisma.lessonContents.findMany({
      where: { lessonId: seed.lesson },
      orderBy: { id: 'asc' }
    })
    const ids = rows.map((r) => r.id)
    expect({
      add: capture(add),
      // The message names the lesson and content ids: masked to keep the snapshot stable
      addAgain: maskIds(
        await both((l) =>
          http(l).post('/lesson-contents').send({
            lessonId: seed.lesson,
            contentId: seed.words,
            contentType: 'VOCABULARY'
          })
        )
      ),
      addInvalid: await both((l) =>
        http(l).post('/lesson-contents').send({ lessonId: 'x', contentId: 1 })
      ),
      list: capture(
        await http()
          .get('/lesson-contents')
          .query({ lessonId: String(seed.lesson), page: '1', limit: '5' })
      ),
      listBadQuery: await both((l) =>
        http(l).get('/lesson-contents').query({ contentType: 'NOPE' })
      ),
      full: await both((l) => http(l).get(`/lesson-contents/${seed.lesson}`)),
      fullNotFound: await both((l) => http(l).get('/lesson-contents/999999')),
      fullInvalidId: await both((l) => http(l).get('/lesson-contents/abc')),
      order: capture(
        await http()
          .put('/lesson-contents/order')
          .send({ contentType: 'VOCABULARY', lessonContentId: [...ids].reverse() })
      ),
      orderInvalid: await both((l) =>
        http(l).put('/lesson-contents/order').send({ lessonContentId: 'x' })
      ),
      deleteOne: capture(await http().delete(`/lesson-contents/${ids[0]}`)),
      deleteOneAgain: await both((l) => http(l).delete(`/lesson-contents/${ids[0]}`)),
      deleteBulk: capture(
        await http()
          .delete('/lesson-contents/bulk')
          .send({ ids: ids.slice(1) })
      ),
      deleteBulkInvalid: await both((l) =>
        http(l).delete('/lesson-contents/bulk').send({ ids: 'x' })
      )
    }).toMatchSnapshot()
  })
})
