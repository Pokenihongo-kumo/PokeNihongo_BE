import { AppModule } from '@/app.module'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_USER_AGENT, TestRoute } from '../support/test-admin'

// Phase 7 Z2c-5f, part 3: modules with no e2e yet — subscription-feature,
// subscription-plan, pokemon. A subscription, a feature and an elemental type
// are seeded; pokemon create/update are public today (@IsPublic), recorded
// with and without a token. Errors in vi and en. Everything created is
// removed afterwards.
describe('Subscription and pokemon batch 5f-3 contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  const seed = { subscription: 0, feature: 0, type: 0 }
  const created = {
    languages: [] as number[],
    plans: [] as number[],
    pokemons: [] as number[]
  }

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
  const page = { currentPage: '1', pageSize: '5' }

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
      { method: 'GET', path: '/subscription-feature' },
      { method: 'GET', path: '/subscription-feature/:subscriptionFeatureId' },
      { method: 'PUT', path: '/subscription-feature/subscription/:subscriptionId' },
      { method: 'DELETE', path: '/subscription-feature/:subscriptionFeatureId' },
      { method: 'GET', path: '/subscription-plan' },
      { method: 'GET', path: '/subscription-plan/discount/:subscriptionPlanId' },
      { method: 'GET', path: '/subscription-plan/user' },
      { method: 'GET', path: '/subscription-plan/:subscriptionPlanId' },
      { method: 'POST', path: '/subscription-plan' },
      { method: 'PUT', path: '/subscription-plan/:subscriptionPlanId' },
      { method: 'DELETE', path: '/subscription-plan/:subscriptionPlanId' },
      { method: 'GET', path: '/pokemon/start-evolution' },
      { method: 'DELETE', path: '/pokemon/:pokemonId' }
    ]
    token = await loginAsTestAdmin(app, routes)
    seed.subscription = (
      await prisma.subscription.create({
        data: {
          nameKey: 'subscription.contract5f.name',
          descriptionKey: 'subscription.contract5f.desc'
        }
      })
    ).id
    seed.feature = (
      await prisma.feature.create({
        data: { nameKey: 'feature.contract5f.name', featureKey: 'XP_MULTIPLIER' }
      })
    ).id
    seed.type = (
      await prisma.elementalType.create({
        data: {
          type_name: 'ct5ffire',
          display_name: { vi: 'Lửa', en: 'Fire', ja: 'ほのお' },
          color_hex: '#EE8130'
        }
      })
    ).id
  })

  afterAll(async () => {
    if (prisma) {
      await prisma.subscriptionFeature.deleteMany({
        where: { subscriptionId: seed.subscription }
      })
      await prisma.subscriptionPlan.deleteMany({
        where: {
          OR: [{ id: { in: created.plans } }, { subscriptionId: seed.subscription }]
        }
      })
      await prisma.subscription.deleteMany({ where: { id: seed.subscription } })
      await prisma.feature.deleteMany({ where: { id: seed.feature } })
      // Public create may have run more than once: match the test numbers too
      await prisma.pokemon.deleteMany({
        where: {
          OR: [
            { id: { in: created.pokemons } },
            { pokedex_number: { in: [99902, 99903, 99904, 99905] } }
          ]
        }
      })
      await prisma.elementalType.deleteMany({ where: { id: seed.type } })
      await prisma.languages.deleteMany({ where: { id: { in: created.languages } } })
    }
    await app?.close()
  })

  it('subscription-feature: set the list, list, detail, delete, errors', async () => {
    const set = await http()
      .put(`/subscription-feature/subscription/${seed.subscription}`)
      .send({ items: [{ featureId: seed.feature, value: '1.5' }] })
    const row = await prisma.subscriptionFeature.findFirst({
      where: { subscriptionId: seed.subscription }
    })
    expect({
      set: capture(set),
      list: capture(await http().get('/subscription-feature').query(page)),
      detail: capture(await http().get(`/subscription-feature/${row?.id}`)),
      setUnknownFeature: await both((l) =>
        http(l)
          .put(`/subscription-feature/subscription/${seed.subscription}`)
          .send({ items: [{ featureId: 999999, value: '1' }] })
      ),
      setUnknownSubscription: await both((l) =>
        http(l)
          .put('/subscription-feature/subscription/999999')
          .send({ items: [{ featureId: seed.feature, value: '1' }] })
      ),
      setEmpty: await both((l) =>
        http(l)
          .put(`/subscription-feature/subscription/${seed.subscription}`)
          .send({ items: [] })
      ),
      notFound: await both((l) => http(l).get('/subscription-feature/999999')),
      invalidId: await both((l) => http(l).get('/subscription-feature/abc')),
      delete: capture(await http().delete(`/subscription-feature/${row?.id}`)),
      deleteAgain: await both((l) => http(l).delete(`/subscription-feature/${row?.id}`))
    }).toMatchSnapshot()
  })

  it('subscription-plan: flow and errors', async () => {
    const body = {
      subscriptionId: seed.subscription,
      isActive: true,
      price: 99000,
      type: 'RECURRING',
      durationInDays: 30
    }
    const create = await http().post('/subscription-plan').send(body)
    const id = create.body.data?.id
    if (id) created.plans.push(id)
    expect({
      create: capture(create),
      list: await both((l) => http(l).get('/subscription-plan').query(page)),
      detail: await both((l) => http(l).get(`/subscription-plan/${id}`)),
      forUser: await both((l) => http(l).get('/subscription-plan/user')),
      discount: await both((l) => http(l).get(`/subscription-plan/discount/${id}`)),
      update: capture(
        await http().put(`/subscription-plan/${id}`).send({ price: 89000 })
      ),
      invalidBody: await both((l) =>
        http(l)
          .post('/subscription-plan')
          .send({ ...body, price: -1, type: 'NOPE' })
      ),
      unknownSubscription: await both((l) =>
        http(l)
          .post('/subscription-plan')
          .send({ ...body, subscriptionId: 999999 })
      ),
      notFound: await both((l) => http(l).get('/subscription-plan/999999')),
      discountNotFound: await both((l) =>
        http(l).get('/subscription-plan/discount/999999')
      ),
      invalidId: await both((l) => http(l).get('/subscription-plan/abc')),
      delete: capture(await http().delete(`/subscription-plan/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/subscription-plan/${id}`))
    }).toMatchSnapshot()
  })

  it('pokemon: flow, public writes and errors', async () => {
    const body = {
      pokedex_number: 99902,
      nameJp: 'コントラクト',
      nameTranslations: { vi: 'Thử', en: 'Contract', ja: 'コントラクト' },
      description: null,
      nextPokemonsId: [],
      isStarted: true,
      rarity: 'COMMON',
      typeIds: [seed.type]
    }
    const create = await http().post('/pokemon').send(body)
    const id = create.body.data?.id
    if (id) created.pokemons.push(id)
    const createWithoutToken = await http('vi', false)
      .post('/pokemon')
      .send({ ...body, pokedex_number: 99903, nameJp: 'コントラクト二' })
    if (createWithoutToken.body.data?.id)
      created.pokemons.push(createWithoutToken.body.data.id)
    expect({
      create: capture(create),
      createWithoutToken: capture(createWithoutToken),
      updateWithoutToken: capture(
        await http('vi', false).put(`/pokemon/${id}`).send({ description: 'public' })
      ),
      list: await both((l) => http(l, false).get('/pokemon').query(page)),
      detail: await both((l) => http(l, false).get(`/pokemon/${id}`)),
      weaknesses: await both((l) => http(l, false).get(`/pokemon/${id}/weaknesses`)),
      evolutionOptions: await both((l) =>
        http(l, false).get(`/pokemon/${id}/evolution-options`)
      ),
      startEvolution: await both((l) => http(l).get('/pokemon/start-evolution')),
      update: capture(await http().put(`/pokemon/${id}`).send({ rarity: 'RARE' })),
      duplicate: await both((l) => http(l).post('/pokemon').send(body)),
      invalidBody: await both((l) =>
        http(l)
          .post('/pokemon')
          .send({
            ...body,
            pokedex_number: 0,
            nameTranslations: { vi: 'x' },
            typeIds: []
          })
      ),
      evolutionWithoutLevel: await both((l) =>
        http(l)
          .post('/pokemon')
          .send({ ...body, pokedex_number: 99904, nextPokemonsId: [id] })
      ),
      unknownType: await both((l) =>
        http(l)
          .post('/pokemon')
          .send({ ...body, pokedex_number: 99905, typeIds: [999999] })
      ),
      notFound: await both((l) => http(l, false).get('/pokemon/999999')),
      weaknessesNotFound: await both((l) =>
        http(l, false).get('/pokemon/999999/weaknesses')
      ),
      invalidId: await both((l) => http(l, false).get('/pokemon/abc')),
      deleteWithoutToken: await both((l) => http(l, false).delete(`/pokemon/${id}`)),
      delete: capture(await http().delete(`/pokemon/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/pokemon/${id}`))
    }).toMatchSnapshot()
  })
})
