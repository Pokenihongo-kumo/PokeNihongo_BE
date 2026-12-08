import { resSchema } from '@/shared/utils/res-schema'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

export const CreatePayOSPaymentBodySchema = z.object({
  invoiceId: z.number().int().positive(),
  buyerName: z.string().max(255).optional(),
  buyerEmail: z.string().email().optional(),
  buyerPhone: z.string().max(20).optional(),
  buyerAddress: z.string().max(500).optional(),
  returnUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional()
})

export type CreatePayOSPaymentBody = z.infer<typeof CreatePayOSPaymentBodySchema>

export class CreatePayOSPaymentBodyDTO extends createZodDto(
  CreatePayOSPaymentBodySchema
) {}

// ---- responses (output only)

// A payment row as stored
export const PaymentRowOutSchema = z.object({
  id: z.number(),
  userId: z.number(),
  invoiceId: z.number(),
  paymentMethod: z.string(),
  amount: z.number(),
  status: z.string(),
  payosOrderId: z.string().nullable(),
  payosPaymentLinkId: z.string().nullable(),
  payosTransactionId: z.string().nullable(),
  payosQrCode: z.string().nullable(),
  payosCheckoutUrl: z.string().nullable(),
  receivedAmount: z.number().nullable(),
  changeAmount: z.number().nullable(),
  gatewayResponse: z.unknown(),
  failureReason: z.string().nullable(),
  paidAt: z.date().nullable(),
  expiredAt: z.date().nullable(),
  processedById: z.number().nullable(),
  deletedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export type PaymentRowOut = z.infer<typeof PaymentRowOutSchema>

// The payment and its link at the provider (an open link read back may miss
// the order code or the expiry)
export const PaymentLinkOutSchema = z.object({
  payment: PaymentRowOutSchema,
  payosData: z.object({
    orderCode: z.number().optional(),
    checkoutUrl: z.string().nullable(),
    qrCode: z.string().nullable(),
    paymentLinkId: z.string().nullable(),
    expiredAt: z.number().optional(),
    amount: z.number()
  })
})

export type PaymentLinkOut = z.infer<typeof PaymentLinkOutSchema>

// POST /payments/payos: `success: true` has always been in this answer
export const PaymentLinkResSchema = resSchema(PaymentLinkOutSchema).extend({
  success: z.literal(true)
})

export type PaymentLinkRes = z.infer<typeof PaymentLinkResSchema>

export class PaymentLinkResDTO extends createZodDto(PaymentLinkResSchema) {}

// POST /invoice: the pending invoice and its payment link
export const InvoiceCheckoutResSchema = resSchema(
  z.object({
    invoice: z.object({
      id: z.number(),
      userId: z.number(),
      subscriptionPlanId: z.number(),
      walletTransactionId: z.number().nullable(),
      subtotalAmount: z.number(),
      discountAmount: z.number(),
      totalAmount: z.number(),
      status: z.string(),
      deletedAt: z.date().nullable(),
      createdAt: z.date(),
      updatedAt: z.date()
    }),
    payment: PaymentLinkOutSchema
  })
)

export type InvoiceCheckoutRes = z.infer<typeof InvoiceCheckoutResSchema>

export class InvoiceCheckoutResDTO extends createZodDto(InvoiceCheckoutResSchema) {}
