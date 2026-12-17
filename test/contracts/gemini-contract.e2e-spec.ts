import { AppModule } from '@/app.module'
import { UserSubscriptionService } from '@/modules/user-subscription/user-subscription.service'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import Redis from 'ioredis'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_ADMIN, TEST_USER_AGENT } from '../support/test-admin'

// Phase 7 Z2c-5e: the 7 /gemini routes with LLM_DRIVER=fake (no Gemini call).
// The mobile app posts recommendations/srs in the background (ignores the
// answer) and pronunciation-assessment (reads data). The test seeds the
// PERSONALIZED_RECOMMENDATIONS prompt with a policy, saved recommendations of
// the test admin, and stands in for the subscription check of the srs route
// (a real one needs a paid invoice). Everything it adds is removed afterwards.
describe('Gemini contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let redis: Redis
  let token: string
  let userId: number
  let hasFeature: jest.SpyInstance
  const created = { model: 0, configModel: 0 }
  const audio = Buffer.from('fake-m4a-bytes')

  const http = (lang = 'vi', auth = true) => {
    const agent = request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', lang)
    return auth ? agent.auth(token, { type: 'bearer' }) : agent
  }
  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(res.body)
  })
  const both = async (send: (lang: string) => request.Test) => ({
    vi: capture(await send('vi')),
    en: capture(await send('en'))
  })
  const clearRecommendationCache = async () => {
    const keys = await redis.keys(`rec:rec:${userId}:*`)
    if (keys.length) await redis.del(...keys)
  }
  const seedPrompt = async () => {
    const model = await prisma.geminiModel.create({
      data: { key: 'contract-gemini-model', displayName: 'contract' }
    })
    const configModel = await prisma.geminiConfigModel.create({
      data: {
        name: 'contract-recommendations',
        geminiModelId: model.id,
        extraParams: { policy: { purpose: 'PERSONALIZED_RECOMMENDATIONS', entities: [] } }
      }
    })
    const prompt = await prisma.geminiConfig.create({
      data: {
        geminiConfigModelId: configModel.id,
        prompt: 'Recommend {{limit}} from {{analysis}}. {{languageInstruction}}'
      }
    })
    await prisma.geminiServiceConfig.create({
      data: {
        serviceType: 'PERSONALIZED_RECOMMENDATIONS',
        geminiConfigId: prompt.id,
        isDefault: true
      }
    })
    created.model = model.id
    created.configModel = configModel.id
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    prisma = app.get(PrismaService)
    redis = app.get<Redis>('REDIS_CLIENT')
    token = await loginAsTestAdmin(app, [
      { method: 'POST', path: '/gemini/recommendations' },
      { method: 'POST', path: '/gemini/recommendations/srs' },
      { method: 'POST', path: '/gemini/recommendations/skills' },
      { method: 'POST', path: '/gemini/pronunciation-assessment' },
      { method: 'GET', path: '/gemini/recommendations/saved' },
      { method: 'GET', path: '/gemini/recommendations/my' },
      { method: 'PUT', path: '/gemini/recommendations/:id/status' }
    ])
    userId = (await prisma.user.findFirstOrThrow({ where: { email: TEST_ADMIN.email } }))
      .id
    hasFeature = jest.spyOn(
      app.get(UserSubscriptionService),
      'getHasByfeatureKeyAndUserId'
    )
  })

  afterAll(async () => {
    if (prisma) {
      await clearRecommendationCache()
      await prisma.userAIRecommendation.deleteMany({ where: { userId } })
      await prisma.geminiServiceConfig.deleteMany({
        where: { geminiConfig: { geminiConfigModelId: created.configModel } }
      })
      await prisma.geminiConfig.deleteMany({
        where: { geminiConfigModelId: created.configModel }
      })
      await prisma.geminiConfigModel.deleteMany({ where: { id: created.configModel } })
      await prisma.geminiModel.deleteMany({ where: { id: created.model } })
    }
    await app?.close()
  })

  it('recommendations without a configured prompt, and the srs subscription check', async () => {
    hasFeature.mockResolvedValue(false)
    expect({
      noPrompt: await both((l) =>
        http(l).post('/gemini/recommendations').field('limit', '5')
      ),
      noPromptSkills: await both((l) =>
        http(l).post('/gemini/recommendations/skills').field('limit', '5')
      ),
      srsWithoutFeature: await both((l) =>
        http(l).post('/gemini/recommendations/srs').field('limit', '5')
      )
    }).toMatchSnapshot()
  })

  it('recommendations with the prompt (fake model)', async () => {
    await seedPrompt()
    hasFeature.mockResolvedValue(true)
    const shapes: Record<string, unknown> = {}
    for (const [name, path] of [
      ['recommendations', '/gemini/recommendations'],
      ['srs', '/gemini/recommendations/srs'],
      ['skills', '/gemini/recommendations/skills']
    ]) {
      await clearRecommendationCache()
      shapes[name] = await both((l) =>
        http(l).post(path).field('limit', '5').field('useServiceAccount', 'false')
      )
    }
    await clearRecommendationCache()
    shapes.limitTooHigh = await both((l) =>
      http(l).post('/gemini/recommendations').field('limit', '99')
    )
    shapes.limitNotANumber = await both((l) =>
      http(l).post('/gemini/recommendations/srs').field('limit', 'abc')
    )
    shapes.noToken = await both((l) =>
      http(l, false).post('/gemini/recommendations').field('limit', '5')
    )
    expect(shapes).toMatchSnapshot()
  })

  it('pronunciation assessment', async () => {
    expect({
      ok: await both((l) =>
        http(l)
          .post('/gemini/pronunciation-assessment')
          .field('referenceText', 'こんにちは')
          .attach('audio', audio, { filename: 'a.m4a', contentType: 'audio/mp4' })
      ),
      noAudio: await both((l) =>
        http(l)
          .post('/gemini/pronunciation-assessment')
          .field('referenceText', 'こんにちは')
      ),
      badAudioType: await both((l) =>
        http(l)
          .post('/gemini/pronunciation-assessment')
          .field('referenceText', 'こんにちは')
          .attach('audio', audio, { filename: 'a.png', contentType: 'image/png' })
      ),
      noReferenceText: await both((l) =>
        http(l)
          .post('/gemini/pronunciation-assessment')
          .attach('audio', audio, { filename: 'a.m4a', contentType: 'audio/mp4' })
      )
    }).toMatchSnapshot()
  })

  it('saved recommendations and their status', async () => {
    const rec = await prisma.userAIRecommendation.create({
      data: { userId, targetType: 'VOCABULARY', targetId: 1, reason: 'Review it' }
    })
    await prisma.userAIRecommendation.create({
      data: {
        userId,
        targetType: 'GRAMMAR',
        targetId: 2,
        reason: 'Again',
        status: 'DONE'
      }
    })
    expect({
      saved: await both((l) => http(l).get('/gemini/recommendations/saved')),
      savedPending: await both((l) =>
        http(l)
          .get('/gemini/recommendations/saved')
          .query({ status: 'PENDING', limit: 1 })
      ),
      savedBadStatus: await both((l) =>
        http(l).get('/gemini/recommendations/saved').query({ status: 'NOPE' })
      ),
      my: await both((l) => http(l).get('/gemini/recommendations/my')),
      setDone: await both((l) =>
        http(l).put(`/gemini/recommendations/${rec.id}/status`).send({ status: 'DONE' })
      ),
      setBadStatus: await both((l) =>
        http(l).put(`/gemini/recommendations/${rec.id}/status`).send({ status: 'NOPE' })
      ),
      setNotFound: await both((l) =>
        http(l).put('/gemini/recommendations/999999/status').send({ status: 'DONE' })
      ),
      setBadId: await both((l) =>
        http(l).put('/gemini/recommendations/abc/status').send({ status: 'DONE' })
      )
    }).toMatchSnapshot()
  })
})
