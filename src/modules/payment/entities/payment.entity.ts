import { PAYMENT_METHOD, PAYMENT_STATUS } from '@/common/constants/invoice.constant'

import { z } from 'zod'

export const PaymentSchema = z.object({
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

export type Payment = z.infer<typeof PaymentSchema>

// What the repo stores when a payment is created
export type CreatePayment = Pick<
  Payment,
  | 'userId'
  | 'invoiceId'
  | 'paymentMethod'
  | 'amount'
  | 'status'
  | 'payosOrderId'
  | 'payosPaymentLinkId'
  | 'payosQrCode'
  | 'payosCheckoutUrl'
  | 'expiredAt'
  | 'processedById'
>
