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

// Phase 7 Z2c-5f, part 2: modules with no e2e yet — gacha-item-rate,
// gacha-roll-history, user-gacha-pity, debuff-round, round-question-answerlog
// (admin CRUD; user-gacha-pity/user/present and gacha-roll-history/user are
// the user's own). Roll history needs a banner, a purchase and a pokemon,
// seeded here; an answer log needs a whole match, so only its errors are
// recorded. Errors in vi and en. Everything created is removed afterwards.
describe('Gacha and battle batch 5f-2 contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  let userId: number
  const seed = { banner: 0, purchase: 0, pokemon: 0 }
  const created = {
    languages: [] as number[],
    rates: [] as number[],
    rolls: [] as number[],
    debuffs: [] as number[],
    logs: [] as number[],
    keys: [] as string[]
  }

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
    const crud = (base: string, param: string): TestRoute[] => [
      { method: 'GET', path: base },
      { method: 'GET', path: `${base}/:${param}` },
      { method: 'POST', path: base },
      { method: 'PUT', path: `${base}/:${param}` },
      { method: 'DELETE', path: `${base}/:${param}` }
    ]
    token = await loginAsTestAdmin(app, [
      ...crud('/gacha-item-rate', 'gachaItemRateId'),
      ...crud('/gacha-roll-history', 'gachaRollHistoryId'),
      { method: 'GET', path: '/gacha-roll-history/user' },
      ...crud('/user-gacha-pity', 'userGachaPityId'),
      { method: 'GET', path: '/user-gacha-pity/user/present' },
      ...crud('/debuff-round', 'debuffRoundId'),
      ...crud('/round-question-answerlog', 'roundQuestionsAnswerLogId')
    ])
    userId = (await prisma.user.findFirstOrThrow({ where: { email: TEST_ADMIN.email } }))
      .id
    seed.banner = (
      await prisma.gachaBanner.create({ data: { nameKey: 'contract.z2c5f.banner' } })
    ).id
    seed.purchase = (
      await prisma.gachaPurchase.create({ data: { userId, bannerId: seed.banner } })
    ).id
    seed.pokemon = (
      await prisma.pokemon.create({
        data: {
          pokedex_number: 99901,
          nameJp: 'コントラクト',
          nameTranslations: { vi: 'contract', en: 'contract', ja: 'コントラクト' }
        }
      })
    ).id
  })

  afterAll(async () => {
    if (prisma) {
      await prisma.roundQuestionsAnswerLog.deleteMany({
        where: { id: { in: created.logs } }
      })
      await prisma.gachaRollHistory.deleteMany({
        where: { OR: [{ id: { in: created.rolls } }, { purchaseId: seed.purchase }] }
      })
      await prisma.userGachaPity.deleteMany({ where: { userId } })
      await prisma.gachaPurchase.deleteMany({ where: { id: seed.purchase } })
      await prisma.gachaBanner.deleteMany({ where: { id: seed.banner } })
      await prisma.pokemon.deleteMany({ where: { id: seed.pokemon } })
      await prisma.gachaItemRate.deleteMany({ where: { id: { in: created.rates } } })
      await prisma.translation.deleteMany({ where: { key: { in: created.keys } } })
      await prisma.debuffRound.deleteMany({ where: { id: { in: created.debuffs } } })
      await prisma.languages.deleteMany({ where: { id: { in: created.languages } } })
    }
    await app?.close()
  })

  it('gacha-item-rate: flow and errors', async () => {
    const create = await http()
      .post('/gacha-item-rate')
      .send({ starType: 'ONE', rate: 50 })
    const id = create.body.data?.id
    if (id) created.rates.push(id)
    const duplicate = await both((l) =>
      http(l).post('/gacha-item-rate').send({ starType: 'ONE', rate: 10 })
    )
    for (const r of [duplicate.vi, duplicate.en]) {
      const dupId = (r.body as { data?: { id?: number } }).data?.id
      if (typeof dupId === 'number') created.rates.push(dupId)
    }
    expect({
      create: capture(create),
      list: capture(await http().get('/gacha-item-rate').query(page)),
      detail: capture(await http().get(`/gacha-item-rate/${id}`)),
      update: capture(await http().put(`/gacha-item-rate/${id}`).send({ rate: 40 })),
      duplicate,
      invalidBody: await both((l) =>
        http(l).post('/gacha-item-rate').send({ starType: 'SIX', rate: 101 })
      ),
      notFound: await both((l) => http(l).get('/gacha-item-rate/999999')),
      invalidId: await both((l) => http(l).get('/gacha-item-rate/abc')),
      delete: capture(await http().delete(`/gacha-item-rate/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/gacha-item-rate/${id}`))
    }).toMatchSnapshot()
  })

  it('user-gacha-pity: present, flow and errors', async () => {
    // present creates the user's PENDING pity on first call; the flow uses it
    const first = await http().get('/user-gacha-pity/user/present')
    const id = first.body.data?.id
    const present = capture(first)
    const presentAgain = capture(await http().get('/user-gacha-pity/user/present'))
    const createWhilePending = await both((l) =>
      http(l).post('/user-gacha-pity').send({ pityCount: 3, status: 'PENDING' })
    )
    expect({
      present,
      presentAgain,
      createWhilePending,
      list: capture(await http().get('/user-gacha-pity').query(page)),
      detail: capture(await http().get(`/user-gacha-pity/${id}`)),
      update: capture(await http().put(`/user-gacha-pity/${id}`).send({ pityCount: 4 })),
      invalidBody: await both((l) =>
        http(l).post('/user-gacha-pity').send({ pityCount: -1, status: 'NOPE' })
      ),
      notFound: await both((l) => http(l).get('/user-gacha-pity/999999')),
      invalidId: await both((l) => http(l).get('/user-gacha-pity/abc')),
      delete: capture(await http().delete(`/user-gacha-pity/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/user-gacha-pity/${id}`))
    }).toMatchSnapshot()
  })

  it('gacha-roll-history: flow and errors', async () => {
    const body = {
      userId,
      purchaseId: seed.purchase,
      bannerId: seed.banner,
      pokemonId: seed.pokemon,
      rarity: 'ONE',
      pityId: null,
      pityNow: 1,
      pityStatus: 'PENDING'
    }
    const create = await http().post('/gacha-roll-history').send(body)
    const id = create.body.data?.id
    if (id) created.rolls.push(id)
    expect({
      create: capture(create),
      list: capture(await http().get('/gacha-roll-history').query(page)),
      mine: capture(await http().get('/gacha-roll-history/user').query(page)),
      detail: capture(await http().get(`/gacha-roll-history/${id}`)),
      update: capture(await http().put(`/gacha-roll-history/${id}`).send({ pityNow: 2 })),
      unknownPokemon: await both((l) =>
        http(l)
          .post('/gacha-roll-history')
          .send({ ...body, pokemonId: 999999 })
      ),
      invalidBody: await both((l) =>
        http(l)
          .post('/gacha-roll-history')
          .send({ ...body, rarity: 'SIX' })
      ),
      notFound: await both((l) => http(l).get('/gacha-roll-history/999999')),
      invalidId: await both((l) => http(l).get('/gacha-roll-history/abc')),
      delete: capture(await http().delete(`/gacha-roll-history/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/gacha-roll-history/${id}`))
    }).toMatchSnapshot()
  })

  it('debuff-round: flow and errors', async () => {
    const names = [
      { key: 'vi', value: 'Thử nghiệm' },
      { key: 'en', value: 'Contract test' }
    ]
    const create = await http()
      .post('/debuff-round')
      .send({ typeDebuff: 'DECREASE_POINT', valueDebuff: 10, nameTranslations: names })
    const id = create.body.data?.id
    if (id) {
      created.debuffs.push(id)
      created.keys.push(create.body.data.nameKey)
    }
    expect({
      create: capture(create),
      list: await both((l) => http(l).get('/debuff-round').query(page)),
      detail: await both((l) => http(l).get(`/debuff-round/${id}`)),
      update: capture(await http().put(`/debuff-round/${id}`).send({ valueDebuff: 20 })),
      invalidBody: await both((l) =>
        http(l)
          .post('/debuff-round')
          .send({ typeDebuff: 'NOPE', valueDebuff: 'x', nameTranslations: names })
      ),
      unknownLanguage: await both((l) =>
        http(l)
          .post('/debuff-round')
          .send({
            typeDebuff: 'ADD_QUESTION',
            valueDebuff: 1,
            nameTranslations: [{ key: 'zz', value: 'x' }]
          })
      ),
      notFound: await both((l) => http(l).get('/debuff-round/999999')),
      invalidId: await both((l) => http(l).get('/debuff-round/abc')),
      delete: capture(await http().delete(`/debuff-round/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/debuff-round/${id}`))
    }).toMatchSnapshot()
  })

  it('round-question-answerlog: list and errors (no match seeded)', async () => {
    const create = await both((l) =>
      http(l)
        .post('/round-question-answerlog')
        .send({ roundQuestionId: 999999, answerId: null, isCorrect: true })
    )
    for (const r of [create.vi, create.en]) {
      const logId = (r.body as { data?: { id?: number } }).data?.id
      if (typeof logId === 'number') created.logs.push(logId)
    }
    expect({
      list: capture(await http().get('/round-question-answerlog').query(page)),
      createUnknownQuestion: create,
      invalidBody: await both((l) =>
        http(l).post('/round-question-answerlog').send({ roundQuestionId: 'x' })
      ),
      notFound: await both((l) => http(l).get('/round-question-answerlog/999999')),
      invalidId: await both((l) => http(l).get('/round-question-answerlog/abc')),
      updateNotFound: await both((l) =>
        http(l).put('/round-question-answerlog/999999').send({ isCorrect: false })
      ),
      deleteNotFound: await both((l) =>
        http(l).delete('/round-question-answerlog/999999')
      )
    }).toMatchSnapshot()
  })
})
