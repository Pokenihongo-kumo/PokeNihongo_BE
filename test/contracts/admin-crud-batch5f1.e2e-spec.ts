import { AppModule } from '@/app.module'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_USER_AGENT, TestRoute } from '../support/test-admin'

// Phase 7 Z2c-5f, part 1: modules with no e2e yet — roles, permissions,
// feature, achievement-group (all admin CRUD). One flow per module (create,
// list, detail, update, delete) and the error cases, errors in vi and en.
// Everything the test creates is removed afterwards (hard delete).
describe('Admin CRUD batch 5f-1 contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  const created = {
    languages: [] as number[],
    roles: [] as number[],
    permissions: [] as number[],
    features: [] as number[],
    groups: [] as number[],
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
  const names = [
    { key: 'vi', value: 'Thử nghiệm' },
    { key: 'en', value: 'Contract test' }
  ]

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    prisma = app.get(PrismaService)
    // Real databases have the vi/en rows; translated names need them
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
      ...crud('/roles', 'roleId'),
      ...crud('/permissions', 'permissionId'),
      ...crud('/feature', 'featureId'),
      ...crud('/achievement-group', 'achievementGroupId')
    ])
  })

  afterAll(async () => {
    if (prisma) {
      await prisma.translation.deleteMany({ where: { key: { in: created.keys } } })
      await prisma.feature.deleteMany({ where: { id: { in: created.features } } })
      await prisma.achievementGroup.deleteMany({ where: { id: { in: created.groups } } })
      // Duplicates are accepted today (201), so match the test names too
      await prisma.role.deleteMany({
        where: { OR: [{ id: { in: created.roles } }, { name: 'contract-role' }] }
      })
      await prisma.permission.deleteMany({
        where: { OR: [{ id: { in: created.permissions } }, { module: 'CONTRACT' }] }
      })
      await prisma.languages.deleteMany({ where: { id: { in: created.languages } } })
    }
    await app?.close()
  })

  it('roles: flow and errors', async () => {
    const create = await http()
      .post('/roles')
      .send({ name: 'contract-role', description: 'test', isActive: true })
    const id = create.body.data?.id
    if (id) created.roles.push(id)
    const permission = await prisma.permission.findFirstOrThrow({
      where: { deletedAt: null }
    })
    expect({
      create: capture(create),
      list: capture(await http().get('/roles').query(page)),
      detail: capture(await http().get(`/roles/${id}`)),
      update: capture(
        await http()
          .put(`/roles/${id}`)
          .send({
            name: 'contract-role',
            description: 'test 2',
            isActive: true,
            permissionIds: [permission.id]
          })
      ),
      duplicate: await both((l) =>
        http(l)
          .post('/roles')
          .send({ name: 'contract-role', description: 'x', isActive: true })
      ),
      invalidBody: await both((l) => http(l).post('/roles').send({ name: 1 })),
      updateUnknownPermission: await both((l) =>
        http(l)
          .put(`/roles/${id}`)
          .send({
            name: 'contract-role',
            description: 'x',
            isActive: true,
            permissionIds: [999999]
          })
      ),
      notFound: await both((l) => http(l).get('/roles/999999')),
      invalidId: await both((l) => http(l).get('/roles/abc')),
      delete: capture(await http().delete(`/roles/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/roles/${id}`))
    }).toMatchSnapshot()
  })

  it('permissions: flow and errors', async () => {
    const body = {
      name: 'contract-permission',
      path: '/contract-test',
      method: 'GET',
      module: 'CONTRACT',
      description: 'test'
    }
    const create = await http().post('/permissions').send(body)
    const id = create.body.data?.id
    if (id) created.permissions.push(id)
    expect({
      create: capture(create),
      list: capture(await http().get('/permissions').query(page)),
      detail: capture(await http().get(`/permissions/${id}`)),
      update: capture(
        await http()
          .put(`/permissions/${id}`)
          .send({ ...body, description: 'test 2' })
      ),
      duplicate: await both((l) => http(l).post('/permissions').send(body)),
      invalidBody: await both((l) =>
        http(l)
          .post('/permissions')
          .send({ ...body, path: '/contract-other', method: 'NOPE' })
      ),
      notFound: await both((l) => http(l).get('/permissions/999999')),
      invalidId: await both((l) => http(l).get('/permissions/abc')),
      delete: capture(await http().delete(`/permissions/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/permissions/${id}`))
    }).toMatchSnapshot()
  })

  it('feature: flow and errors', async () => {
    const create = await http()
      .post('/feature')
      .send({ featureKey: 'COIN_MULTIPLIER', nameTranslations: names })
    const id = create.body.data?.id
    if (id) {
      created.features.push(id)
      created.keys.push(create.body.data.nameKey)
    }
    expect({
      create: capture(create),
      list: await both((l) => http(l).get('/feature').query(page)),
      detail: await both((l) => http(l).get(`/feature/${id}`)),
      update: capture(
        await http()
          .put(`/feature/${id}`)
          .send({ nameTranslations: [{ key: 'vi', value: 'Thử hai' }] })
      ),
      invalidBody: await both((l) =>
        http(l).post('/feature').send({ featureKey: 'NOPE', nameTranslations: names })
      ),
      unknownLanguage: await both((l) =>
        http(l)
          .post('/feature')
          .send({
            featureKey: 'XP_MULTIPLIER',
            nameTranslations: [{ key: 'zz', value: 'x' }]
          })
      ),
      notFound: await both((l) => http(l).get('/feature/999999')),
      invalidId: await both((l) => http(l).get('/feature/abc')),
      delete: capture(await http().delete(`/feature/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/feature/${id}`))
    }).toMatchSnapshot()
  })

  it('achievement-group: flow and errors', async () => {
    const create = await http()
      .post('/achievement-group')
      .send({ displayOrder: 1, isActive: true, nameTranslations: names })
    const id = create.body.data?.id
    if (id) {
      created.groups.push(id)
      created.keys.push(create.body.data.nameKey)
    }
    expect({
      create: capture(create),
      list: await both((l) => http(l).get('/achievement-group').query(page)),
      detail: await both((l) => http(l).get(`/achievement-group/${id}`)),
      update: capture(
        await http().put(`/achievement-group/${id}`).send({ displayOrder: 2 })
      ),
      invalidBody: await both((l) =>
        http(l)
          .post('/achievement-group')
          .send({ displayOrder: -1, nameTranslations: names })
      ),
      unknownLanguage: await both((l) =>
        http(l)
          .post('/achievement-group')
          .send({ displayOrder: 3, nameTranslations: [{ key: 'zz', value: 'x' }] })
      ),
      notFound: await both((l) => http(l).get('/achievement-group/999999')),
      invalidId: await both((l) => http(l).get('/achievement-group/abc')),
      delete: capture(await http().delete(`/achievement-group/${id}`)),
      deleteAgain: await both((l) => http(l).delete(`/achievement-group/${id}`))
    }).toMatchSnapshot()
  })
})
