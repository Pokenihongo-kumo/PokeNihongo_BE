import { AppModule } from '@/app.module'
import { walletType } from '@/common/constants/wallet.constant'
import { FakePaymentAdapter } from '@/infrastructure/integrations/payment/fake-payment.adapter'
import { PrismaService } from '@/shared/services/prisma.service'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_ADMIN, TEST_USER_AGENT } from '../support/test-admin'

// POST /invoice (mobile subscription screen), batch 6d. PokeCoin may pay at
// most half the plan price (GET /subscription-plan/discount/:id says so, and
// the app caps it), but the invoice took any discount: 90% off, or the whole
// price. One pending invoice per plan and user. PayOS is faked at the PaymentGateway port (PAYMENT_DRIVER=fake).
// Phase 7 Z2c-5a baseline: the bodies of POST /invoice (checkout: invoice +
// payment link) and POST /payments/payos (a new link, then the open one
// again), with the fake payment driver. Setup as in invoice-create. Recorded
// before the serializers were added; they must keep these snapshots.
describe('Payment serializers contract (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let token: string
  let userId: number
  let walletId: number
  let originalCoins: number | null = null
  const stamp = Date.now()
  const created = { subscription: 0, plans: [] as number[] }
  const PRICE = 100000

  const http = (lang = 'vi') =>
    request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', lang)
      .auth(token, { type: 'bearer' })
  const order = (subscriptionPlanId: number, discountAmount: number, lang = 'vi') =>
    http(lang).post('/invoice').send({ subscriptionPlanId, discountAmount })
  const coins = async () =>
    (await prisma.wallet.findUniqueOrThrow({ where: { id: walletId } })).balance
  const newPlan = async () => {
    const plan = await prisma.subscriptionPlan.create({
      data: {
        subscriptionId: created.subscription,
        price: PRICE,
        type: 'LIFETIME',
        isActive: true
      }
    })
    created.plans.push(plan.id)
    return plan.id
  }
  const invoicesOf = (subscriptionPlanId: number) =>
    prisma.invoice.findMany({ where: { userId, subscriptionPlanId } })

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    prisma = app.get(PrismaService)
    token = await loginAsTestAdmin(app, [
      { method: 'POST', path: '/invoice' },
      { method: 'POST', path: '/payments/payos' }
    ])
    userId = (await prisma.user.findUniqueOrThrow({ where: { email: TEST_ADMIN.email } }))
      .id
    const wallet = await prisma.wallet.findUnique({
      where: { userId_type: { userId, type: walletType.POKE_COINS } }
    })
    originalCoins = wallet?.balance ?? null
    walletId = (
      wallet ??
      (await prisma.wallet.create({ data: { userId, type: walletType.POKE_COINS } }))
    ).id
    await prisma.wallet.update({ where: { id: walletId }, data: { balance: PRICE * 10 } })
    created.subscription = (
      await prisma.subscription.create({
        data: {
          nameKey: `subscription.invoice${stamp}.name`,
          descriptionKey: `subscription.invoice${stamp}.desc`
        }
      })
    ).id
    jest.spyOn(FakePaymentAdapter.prototype, 'createLink').mockImplementation(
      async (req: { orderCode: number; amount: number }) =>
        ({
          orderCode: req.orderCode,
          checkoutUrl: `https://pay.example.test/${req.orderCode}`,
          qrCode: 'qr',
          paymentLinkId: `link-${req.orderCode}`,
          expiredAt: Math.floor(Date.now() / 1000) + 900,
          amount: req.amount
        }) as never
    )
  })

  afterAll(async () => {
    jest.restoreAllMocks()
    if (prisma) {
      const invoices = await prisma.invoice.findMany({
        where: { subscriptionPlanId: { in: created.plans } },
        select: { id: true }
      })
      const ids = invoices.map((i) => i.id)
      await prisma.walletTransaction.deleteMany({
        where: { userId, referenceId: { in: ids }, purpose: 'SUBSCRIPTION' }
      })
      await prisma.invoice.updateMany({
        where: { id: { in: ids } },
        data: { walletTransactionId: null }
      })
      await prisma.userSubscription.deleteMany({ where: { invoiceId: { in: ids } } })
      await prisma.payment.deleteMany({ where: { invoiceId: { in: ids } } })
      await prisma.invoice.deleteMany({ where: { id: { in: ids } } })
      await prisma.subscriptionPlan.deleteMany({ where: { id: { in: created.plans } } })
      await prisma.subscription.deleteMany({ where: { id: created.subscription } })
      if (originalCoins === null) await prisma.wallet.delete({ where: { id: walletId } })
      else
        await prisma.wallet.update({
          where: { id: walletId },
          data: { balance: originalCoins }
        })
    }
    await app?.close()
  })

  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(res.body)
  })

  it('checkout, a payment link, the open link again', async () => {
    const checkout = await order(await newPlan(), 0)
    const planId = await newPlan()
    const invoice = await prisma.invoice.create({
      data: {
        userId,
        subscriptionPlanId: planId,
        subtotalAmount: PRICE,
        discountAmount: 0,
        totalAmount: PRICE
      }
    })
    const link = await http().post('/payments/payos').send({ invoiceId: invoice.id })
    const again = await http().post('/payments/payos').send({ invoiceId: invoice.id })
    expect({
      checkout: capture(checkout),
      link: capture(link),
      again: capture(again)
    }).toMatchSnapshot()
  })
})
