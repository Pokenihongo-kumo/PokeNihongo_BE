import { AppModule } from '@/app.module'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_USER_AGENT } from '../support/test-admin'

// Phase 7 Z2c-4: every dashboard route through its response serializer on the
// test DB (a season and a gacha banner are made so the detail routes answer).
// The test DB holds little, so arrays are mostly empty here; the schemas were
// also checked against a full database with scripts/inventory/dashboard-shapes.ts
// (read-only connection). Volatile keys (period buckets) become N.
describe('Dashboard serializers contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  const stamp = Date.now() % 1_000_000
  const created = { season: 0, banner: 0 }

  const http = () =>
    request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', 'vi')
      .auth(token, { type: 'bearer' })
  // period keys (2026-12, a day or a week range) depend on today: one key kept
  const normalize = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(normalize)
    if (v && typeof v === 'object') {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>).map(([k, x]) =>
          k === 'periodStats' && x && typeof x === 'object'
            ? [
                k,
                Object.values(x as object)
                  .slice(0, 1)
                  .map(normalize)
              ]
            : [k, normalize(x)]
        )
      )
    }
    return v
  }
  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(normalize(res.body))
  })

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    prisma = app.get(PrismaService)
    token = await loginAsTestAdmin(
      app,
      [
        'subscription-stats',
        'subscription-stats/revennue',
        'subscription-stats/yearly-revenue',
        'subscription-stats/register-recently',
        'user-growth/total-users',
        'user-growth/new-users',
        'user-growth/active-users',
        'user-growth/account-activation',
        'user-growth/jlpt-distribution',
        'engagement/streak-retention',
        'engagement/starter-pokemon-distribution',
        'engagement/battle-activity',
        'engagement/sparkles-accumulation',
        'engagement/popular-content',
        'content-performance/completion-rate',
        'leaderboard-season/overview',
        'leaderboard-season/stats',
        'leaderboard-season/:seasonId',
        'gacha-stats/overview',
        'gacha-stats/:gachaBannerId'
      ].map((path) => ({ method: 'GET' as const, path: `/dashboard/${path}` }))
    )
    const now = new Date()
    created.season = (
      await prisma.leaderboardSeason.create({
        data: {
          nameKey: `contract.z2c4.season.${stamp}`,
          startDate: new Date(now.getTime() - 86_400_000),
          endDate: new Date(now.getTime() + 86_400_000)
        }
      })
    ).id
    created.banner = (
      await prisma.gachaBanner.create({
        data: { nameKey: `contract.z2c4.banner.${stamp}` }
      })
    ).id
  })

  // Leave the test DB as it was
  afterAll(async () => {
    if (prisma) {
      if (created.season) {
        await prisma.leaderboardSeason.delete({ where: { id: created.season } })
      }
      if (created.banner)
        await prisma.gachaBanner.delete({ where: { id: created.banner } })
    }
    await app?.close()
  })

  it('every route', async () => {
    const get = async (path: string, query: Record<string, string> = {}) =>
      capture(await http().get(`/dashboard/${path}`).query(query))
    expect({
      subStats: await get('subscription-stats'),
      revenue: await get('subscription-stats/revennue', { month: '1', year: '2026' }),
      yearlyRevenue: await get('subscription-stats/yearly-revenue', { year: '2026' }),
      registerRecently: await get('subscription-stats/register-recently'),
      totalUsers: await get('user-growth/total-users'),
      newUsers: await get('user-growth/new-users', { period: 'month' }),
      activeUsers: await get('user-growth/active-users', { period: 'week' }),
      accountActivation: await get('user-growth/account-activation'),
      jlptDistribution: await get('user-growth/jlpt-distribution'),
      streakRetention: await get('engagement/streak-retention'),
      starterPokemon: await get('engagement/starter-pokemon-distribution'),
      battleActivity: await get('engagement/battle-activity'),
      sparkles: await get('engagement/sparkles-accumulation'),
      popularContent: await get('engagement/popular-content'),
      completionRate: await get('content-performance/completion-rate'),
      seasonOverview: await get('leaderboard-season/overview'),
      seasonStats: await get('leaderboard-season/stats', { period: 'month' }),
      seasonDetail: await get(`leaderboard-season/${created.season}`, {
        period: 'month'
      }),
      gachaOverview: await get('gacha-stats/overview'),
      gachaDetail: await get(`gacha-stats/${created.banner}`)
    }).toMatchSnapshot()
  })
})
