import { AppModule } from '@/app.module'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_USER_AGENT, TestRoute } from '../support/test-admin'

// Phase 7 Z2c-5d: the 25 gemini-config routes as they are (the web admin's AI
// pages call 18 of them and read data.data; on error they show message).
// One flow over a fresh config model, prompt and service mapping, plus the
// error cases, in vi and en. Rows the test creates are removed afterwards.
describe('Gemini config contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  const before = { models: [] as number[], presets: [] as number[] }
  // every route looks up the request language first (404 without it)
  const languages: number[] = []

  const P = '/gemini-config'
  const routes: TestRoute[] = [
    ['GET', '/promt'],
    ['GET', '/promt/:geminiConfigId'],
    ['POST', '/promt'],
    ['PUT', '/promt/:geminiConfigId'],
    ['DELETE', '/promt/:geminiConfigId'],
    ['GET', '/models'],
    ['GET', '/presets'],
    ['POST', '/presets/seed-default'],
    ['POST', '/models/seed-default'],
    ['GET', '/config-models'],
    ['GET', '/config-models/:id'],
    ['POST', '/config-models'],
    ['PUT', '/config-models/:id'],
    ['PATCH', '/config-models/:id/policy'],
    ['PATCH', '/config-models/:id/preset'],
    ['DELETE', '/config-models/:id'],
    ['GET', '/admin/schema'],
    ['GET', '/admin/schema/fields'],
    ['POST', '/service-configs'],
    ['GET', '/service-configs'],
    ['PATCH', '/service-configs/:id/set-default'],
    ['PUT', '/service-configs/:id'],
    ['PATCH', '/service-configs/:id/toggle'],
    ['DELETE', '/service-configs/:id']
  ].map(([method, path]) => ({ method, path: P + path }) as TestRoute)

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
    before.models = (await prisma.geminiModel.findMany({ select: { id: true } })).map(
      (m) => m.id
    )
    before.presets = (
      await prisma.geminiModelPreset.findMany({ select: { id: true } })
    ).map((p) => p.id)
    for (const [code, name] of [
      ['vi', 'Tiếng Việt'],
      ['en', 'English']
    ]) {
      if (await prisma.languages.findUnique({ where: { code } })) continue
      languages.push((await prisma.languages.create({ data: { code, name } })).id)
    }
    token = await loginAsTestAdmin(app, routes)
  })

  afterAll(async () => {
    if (prisma) {
      const models = await prisma.geminiConfigModel.findMany({
        where: { name: { startsWith: 'contract-' } },
        select: { id: true }
      })
      const ids = models.map((m) => m.id)
      await prisma.geminiServiceConfig.deleteMany({
        where: { geminiConfig: { geminiConfigModelId: { in: ids } } }
      })
      await prisma.geminiConfig.deleteMany({
        where: { geminiConfigModelId: { in: ids } }
      })
      await prisma.geminiConfigModel.deleteMany({ where: { id: { in: ids } } })
      await prisma.geminiModelPreset.deleteMany({
        where: { id: { notIn: before.presets } }
      })
      await prisma.geminiModel.deleteMany({ where: { id: { notIn: before.models } } })
      await prisma.languages.deleteMany({ where: { id: { in: languages } } })
    }
    await app?.close()
  })

  it('one flow over every route', async () => {
    const shapes: Record<string, unknown> = {}
    const step = async (name: string, send: request.Test) => {
      const res = await send
      shapes[name] = capture(res)
      return res
    }

    await step('seedModels', http().post(`${P}/models/seed-default`))
    const models = await step('listModels', http('en').get(`${P}/models`))
    await step('seedPresets', http().post(`${P}/presets/seed-default`))
    const presets = await step('listPresets', http().get(`${P}/presets`))
    const geminiModelId = models.body.data[0].id
    const presetKey = presets.body.data[0].key

    const created = await step(
      'createConfigModel',
      http()
        .post(`${P}/config-models`)
        .send({
          name: 'contract-model',
          geminiModelId,
          maxTokens: 2048,
          jsonMode: true,
          systemInstruction: 'Be brief',
          safetySettings: { HARASSMENT: 'BLOCK_NONE' },
          extraParams: { responseMimeType: 'application/json' },
          isEnabled: true
        })
    )
    const modelId = created.body.data.id
    await step('listConfigModels', http().get(`${P}/config-models`))
    await step('getConfigModel', http('en').get(`${P}/config-models/${modelId}`))
    await step(
      'updateConfigModel',
      http().put(`${P}/config-models/${modelId}`).send({ name: 'contract-model-2' })
    )
    await step(
      'policy',
      http()
        .patch(`${P}/config-models/${modelId}/policy`)
        .send({
          policy: {
            purpose: 'PERSONALIZED_RECOMMENDATIONS',
            entities: [{ entity: 'Vocabulary', scope: 'ALL', fields: ['wordJp'] }],
            maskingRules: {}
          }
        })
    )
    await step(
      'preset',
      http().patch(`${P}/config-models/${modelId}/preset`).send({ presetKey })
    )

    const prompt = await step(
      'createPrompt',
      http()
        .post(`${P}/promt`)
        .send({ geminiConfigModelId: modelId, prompt: 'Say {{text}}', isActive: true })
    )
    const promptId = prompt.body.data.id
    await step('listPrompts', http().get(`${P}/promt`))
    await step('getPrompt', http('en').get(`${P}/promt/${promptId}`))
    await step(
      'updatePrompt',
      http().put(`${P}/promt/${promptId}`).send({ prompt: 'Say {{text}} again' })
    )

    const mapping = await step(
      'createServiceConfig',
      http().post(`${P}/service-configs`).send({
        serviceType: 'AI_KAIWA_TRANSLATION',
        geminiConfigId: promptId,
        isDefault: false,
        isActive: true
      })
    )
    const mappingId = mapping.body.id ?? mapping.body.data?.id
    await step('listServiceConfigs', http().get(`${P}/service-configs`))
    await step(
      'setDefault',
      http('en').patch(`${P}/service-configs/${mappingId}/set-default`)
    )
    await step(
      'updateServiceConfig',
      http().put(`${P}/service-configs/${mappingId}`).send({ geminiConfigId: promptId })
    )
    await step(
      'toggle',
      http().patch(`${P}/service-configs/${mappingId}/toggle`).send({ isActive: false })
    )
    await step('deleteServiceConfig', http().delete(`${P}/service-configs/${mappingId}`))

    await step('adminSchema', http().get(`${P}/admin/schema`).query({ q: 'vocab' }))
    await step(
      'adminSchemaFields',
      http().get(`${P}/admin/schema/fields`).query({ entities: 'Vocabulary,Nope' })
    )

    await step('deletePrompt', http().delete(`${P}/promt/${promptId}`))
    await step('deleteConfigModel', http().delete(`${P}/config-models/${modelId}`))

    expect(shapes).toMatchSnapshot()
  })

  it('errors', async () => {
    const created = await http()
      .post(`${P}/config-models`)
      .send({
        name: 'contract-errors',
        geminiModelId: (await http().get(`${P}/models`)).body.data[0].id
      })
    const modelId = created.body.data.id
    const prompt = await http()
      .post(`${P}/promt`)
      .send({ geminiConfigModelId: modelId, prompt: 'p', isActive: true })
    const promptId = prompt.body.data.id
    const mapping = { serviceType: 'AI_KAIWA_ROOM_TITLE', geminiConfigId: promptId }
    await http().post(`${P}/service-configs`).send(mapping)

    expect({
      promptNotFound: await both((l) => http(l).get(`${P}/promt/999999`)),
      promptBadId: await both((l) => http(l).get(`${P}/promt/abc`)),
      promptBadBody: await both((l) => http(l).post(`${P}/promt`).send({ prompt: '' })),
      promptUnknownModel: await both((l) =>
        http(l)
          .post(`${P}/promt`)
          .send({ geminiConfigModelId: 999999, prompt: 'p', isActive: true })
      ),
      updatePromptNotFound: await both((l) =>
        http(l).put(`${P}/promt/999999`).send({ prompt: 'x' })
      ),
      deletePromptNotFound: await both((l) => http(l).delete(`${P}/promt/999999`)),
      configModelNotFound: await both((l) => http(l).get(`${P}/config-models/999999`)),
      configModelBadId: await both((l) => http(l).get(`${P}/config-models/abc`)),
      configModelBadBody: await both((l) =>
        http(l).post(`${P}/config-models`).send({ name: '' })
      ),
      configModelDuplicate: await both((l) =>
        http(l).post(`${P}/config-models`).send({
          name: 'contract-errors',
          geminiModelId: created.body.data.geminiModelId
        })
      ),
      updateConfigModelNotFound: await both((l) =>
        http(l).put(`${P}/config-models/999999`).send({ name: 'contract-x' })
      ),
      policyNotFound: await both((l) =>
        http(l).patch(`${P}/config-models/999999/policy`).send({ policy: {} })
      ),
      presetUnknown: await both((l) =>
        http(l)
          .patch(`${P}/config-models/${modelId}/preset`)
          .send({ presetKey: 'no-such-preset' })
      ),
      presetModelNotFound: await both((l) =>
        http(l).patch(`${P}/config-models/999999/preset`).send({ presetKey: 'balanced' })
      ),
      deleteConfigModelNotFound: await both((l) =>
        http(l).delete(`${P}/config-models/999999`)
      ),
      serviceConfigDuplicate: await both((l) =>
        http(l).post(`${P}/service-configs`).send(mapping)
      ),
      serviceConfigBadBody: await both((l) =>
        http(l).post(`${P}/service-configs`).send({ serviceType: 'NOPE' })
      ),
      setDefaultNotFound: await both((l) =>
        http(l).patch(`${P}/service-configs/999999/set-default`)
      ),
      updateServiceConfigNotFound: await both((l) =>
        http(l).put(`${P}/service-configs/999999`).send({ geminiConfigId: promptId })
      ),
      toggleNotFound: await both((l) =>
        http(l).patch(`${P}/service-configs/999999/toggle`).send({ isActive: true })
      ),
      deleteServiceConfigNotFound: await both((l) =>
        http(l).delete(`${P}/service-configs/999999`)
      )
    }).toMatchSnapshot()
  })
})
