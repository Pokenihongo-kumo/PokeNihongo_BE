// Phase 7 Z2c-4: the shapes the dashboard routes really return, read from a
// database through a READ-ONLY connection (default_transaction_read_only=on:
// Postgres refuses any write). Every array element is merged, so a field that
// is null in some rows shows as "string|null". With --check it also parses
// each result with the route's response schema and lists what fails.
//
// Usage (DATABASE_URL from the env or .env):
//   npx ts-node -r tsconfig-paths/register scripts/inventory/dashboard-shapes.ts [--check]
import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { DashboardRepo } from '@/modules/dashboard/dashboard.repo'
import { DashboardService } from '@/modules/dashboard/dashboard.service'

const readOnlyUrl = (url: string) => {
  const u = new URL(url)
  u.searchParams.set('options', '-c default_transaction_read_only=on')
  return u.toString()
}

const merge = (a: unknown, b: unknown): unknown => {
  if (a === undefined) return b
  if (typeof a === 'string' && typeof b === 'string') {
    return [...new Set([...a.split('|'), ...b.split('|')])].sort().join('|')
  }
  if (Array.isArray(a) && Array.isArray(b))
    return [merge(a[0], b[0])].filter((x) => x !== undefined)
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
    const out: Record<string, unknown> = {}
    for (const k of new Set([...Object.keys(a), ...Object.keys(b as object)])) {
      const x = (a as Record<string, unknown>)[k]
      const y = (b as Record<string, unknown>)[k]
      out[k] =
        x === undefined
          ? merge('missing', y)
          : y === undefined
            ? merge(x, 'missing')
            : merge(x, y)
    }
    return out
  }
  return `${typeof a === 'string' ? a : JSON.stringify(a)}|${typeof b === 'string' ? b : 'object'}`
}
const shape = (v: unknown): unknown => {
  if (v === null) return 'null'
  if (v instanceof Date) return 'Date'
  if (typeof v === 'bigint') return 'bigint'
  if (v && typeof v === 'object' && v.constructor?.name === 'Decimal') return 'Decimal'
  if (Array.isArray(v))
    return v.length ? [v.map(shape).reduce((a, b) => merge(a, b))] : []
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, shape((v as Record<string, unknown>)[k])])
    )
  }
  return typeof v
}

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  const prisma = new PrismaClient({ datasources: { db: { url: readOnlyUrl(url) } } })
  // Refuse to go on unless the session really is read-only
  const [{ default_transaction_read_only: ro }] = await prisma.$queryRawUnsafe<
    { default_transaction_read_only: string }[]
  >('SHOW default_transaction_read_only')
  if (ro !== 'on') throw new Error(`connection is not read-only (${ro}): stopping`)
  const languages = {
    getIdByCode: async (code: string) =>
      (await prisma.languages.findUnique({ where: { code } }))?.id ?? null
  }
  const service = new DashboardService(
    new DashboardRepo(prisma as never),
    languages as never
  )
  const season = await prisma.leaderboardSeason.findFirst({ orderBy: { id: 'desc' } })
  const banner = await prisma.gachaBanner.findFirst({ orderBy: { id: 'desc' } })
  const calls: Record<string, () => Promise<unknown>> = {
    getSubStats: () => service.getSubStats('vi'),
    getSubStatsRevenue: () => service.getSubStatsRevenue('vi'),
    getYearlyRevenue: () => service.getYearlyRevenue('vi'),
    getListUserRegister: () =>
      service.getListUserRegister({ currentPage: 1, pageSize: 50 } as never, 'vi'),
    getTotalUsers: () => service.getTotalUsers(),
    getNewUsers: () => service.getNewUsers('month'),
    getActiveUsers: () => service.getActiveUsers('week'),
    getAccountActivation: () => service.getAccountActivation(),
    getJLPTDistribution: () => service.getJLPTDistribution(),
    getStreakRetention: () => service.getStreakRetention(),
    getStarterPokemonDistribution: () => service.getStarterPokemonDistribution(),
    getBattleActivity: () => service.getBattleActivity('vi'),
    getSparklesAccumulation: () => service.getSparklesAccumulation(),
    getPopularContent: () => service.getPopularContent('vi'),
    getLessonCompletionRate: () => service.getLessonCompletionRate('vi'),
    getLeaderboardSeasonOverview: () => service.getLeaderboardSeasonOverview('vi'),
    getLeaderboardSeasonStats: () =>
      service.getLeaderboardSeasonStats('vi', 1, 50, 'month'),
    getLeaderboardSeasonDetail: () =>
      season
        ? service.getLeaderboardSeasonDetail(season.id, 'vi', 'month')
        : Promise.resolve('no season'),
    getGachaStatsOverview: () => service.getGachaStatsOverview('vi', 1, 50),
    getGachaStatsDetail: () =>
      banner ? service.getGachaStatsDetail(banner.id, 'vi') : Promise.resolve('no banner')
  }
  const check = process.argv.includes('--check')
  const schemas = check ? await import('@/modules/dashboard/dto/dashboard.zod-dto') : null
  const out: Record<string, unknown> = {}
  let failed = 0
  for (const [name, call] of Object.entries(calls)) {
    try {
      const data = await call()
      out[name] = shape(data)
      if (schemas) {
        const key = `${name[3].toLowerCase()}${name.slice(4)}`
        const schema = (
          schemas as unknown as Record<
            string,
            {
              safeParse: (v: unknown) => {
                success: boolean
                error?: { issues: unknown[] }
              }
            }
          >
        )[`Dashboard${name.slice(3)}ResSchema`]
        if (!schema) {
          console.log(`no schema for ${name} (${key})`)
          continue
        }
        const r = schema.safeParse({ statusCode: 200, data })
        if (!r.success) {
          failed++
          console.log(`FAIL ${name}: ${JSON.stringify(r.error?.issues.slice(0, 3))}`)
        }
      }
    } catch (e) {
      out[name] = `error: ${(e as Error).message.split('\n')[0]}`
    }
  }
  if (!check) console.log(JSON.stringify(out, null, 2))
  else console.log(`checked ${Object.keys(calls).length} routes, ${failed} failed`)
  await prisma.$disconnect()
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
