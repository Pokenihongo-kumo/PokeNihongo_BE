import { PAYMENT_METHOD, PAYMENT_STATUS } from '@/common/constants/invoice.constant'

import { z } from 'zod'

const PaymentSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number(),
  invoiceId: z.number(),
  paymentMethod: z
    .enum([PAYMENT_METHOD.BANK_TRANSFER])
    .default(PAYMENT_METHOD.BANK_TRANSFER),
  amount: z.number().int().min(0),
  status: z.enum([
    PAYMENT_STATUS.PENDING,
    PAYMENT_STATUS.PROCESSING,
    PAYMENT_STATUS.PAID,
    PAYMENT_STATUS.FAILED,
    PAYMENT_STATUS.CANCELLED,
    PAYMENT_STATUS.EXPIRED,
    PAYMENT_STATUS.REFUNDED
  ]),
  payosOrderId: z.string().nullable(),
  payosPaymentLinkId: z.string().nullable(),
  payosTransactionId: z.string().nullable(),
  payosQrCode: z.string().nullable(),
  payosCheckoutUrl: z.string().url().nullable(),
  receivedAmount: z.number().min(0).nullable(),
  changeAmount: z.number().min(0).nullable(),
  gatewayResponse: z.any().nullable(),
  failureReason: z.string().max(1000).nullable(),
  paidAt: z.date().nullable(),
  expiredAt: z.date().nullable(),
  processedById: z.number().int().positive().nullable(),
  deletedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

const CreatePaymentSchema = PaymentSchema.pick({
  userId: true,
  invoiceId: true,
  paymentMethod: true,
  amount: true,
  status: true,
  payosOrderId: true,
  payosPaymentLinkId: true,
  payosQrCode: true,
  payosCheckoutUrl: true,
  expiredAt: true,
  processedById: true
})

export type Payment = z.infer<typeof PaymentSchema>

export type CreatePayment = z.infer<typeof CreatePaymentSchema>
