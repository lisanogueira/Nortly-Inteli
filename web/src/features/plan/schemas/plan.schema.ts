import { z } from 'zod';
import type { CheckoutFormValues, PlanOverview } from '../interfaces/plan.interface';

const usageItemSchema = z.object({ used: z.number(), limit: z.number() });

export const planOverviewSchema = z.object({
  priceCents: z.number(),
  refundDays: z.number(),
  limits: z.object({ free: z.number(), paid: z.number() }),
  subscription: z.object({
    tier: z.enum(['free', 'paid']),
    status: z.enum(['none', 'active', 'canceling']),
    renewsAt: z.string().nullable(),
    method: z.enum(['card', 'pix']).nullable(),
    cardLast4: z.string().nullable(),
  }),
  usage: z.object({ resume: usageItemSchema, interview: usageItemSchema }),
}) satisfies z.ZodType<PlanOverview>;

function isFutureExpiry(value: string): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export const checkoutFormSchema = z
  .object({
    cardNumber: z.string(),
    expiry: z.string(),
    cvc: z.string(),
  })
  .superRefine((values, context) => {
    if (!/^\d{16}$/.test(digitsOnly(values.cardNumber))) {
      context.addIssue({
        code: 'custom',
        path: ['cardNumber'],
        message: 'Confira o número do cartão.',
      });
    }
    if (!isFutureExpiry(values.expiry)) {
      context.addIssue({ code: 'custom', path: ['expiry'], message: 'Use o formato MM/AA.' });
    }
    if (!/^\d{3,4}$/.test(values.cvc.trim())) {
      context.addIssue({
        code: 'custom',
        path: ['cvc'],
        message: 'Use 3 ou 4 números.',
      });
    }
  }) satisfies z.ZodType<CheckoutFormValues>;

export function cardLast4(cardNumber: string): string {
  return digitsOnly(cardNumber).slice(-4);
}
