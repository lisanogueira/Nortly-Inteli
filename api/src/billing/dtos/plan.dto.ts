import { z } from 'zod';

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
});

export type PlanOverviewView = z.output<typeof planOverviewSchema>;

export const subscribeSchema = z
  .object({
    method: z.enum(['card', 'pix']),
    cardLast4: z.string().nullable(),
  })
  .refine((body) => body.method === 'pix' || /^\d{4}$/.test(body.cardLast4 ?? ''), {
    path: ['cardLast4'],
    message: 'Card payments need the last 4 digits',
  })
  .transform((body) => ({
    method: body.method,
    cardLast4: body.method === 'card' ? body.cardLast4 : null,
  }));

export type SubscribeBody = z.output<typeof subscribeSchema>;

export const resumeSchema = z.object({ cancelAtPeriodEnd: z.literal(false) });

export type ResumeBody = z.output<typeof resumeSchema>;
