import { z } from 'zod';

const itemDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  plan: z.enum(['free', 'paid']),
  status: z.enum(['open', 'suspended', 'banned', 'closed']),
  createdAt: z.string(),
  version: z.number(),
});

export const userListPageDtoSchema = z.object({
  items: z.array(itemDtoSchema),
  nextCursor: z.string().nullable(),
});

export const userDetailDtoSchema = itemDtoSchema.extend({
  career: z.object({ id: z.string(), name: z.string() }).nullable(),
  onboardingCompleted: z.boolean(),
  sanctions: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['suspension', 'ban']),
      reason: z.string(),
      startsAt: z.string(),
      endsAt: z.string().nullable(),
      liftedAt: z.string().nullable(),
    }),
  ),
  cases: z.array(
    z.object({
      id: z.string(),
      targetType: z.string(),
      resolution: z.string().nullable(),
      openedAt: z.string(),
    }),
  ),
  purgeAt: z.string().nullable(),
});

export type UserDetailDto = z.infer<typeof userDetailDtoSchema>;

export const minimumSearchLength = 3;

export const suspensionLimits = { min: 1, max: 30 } as const;

export const confirmationWords = { ban: 'BANIR', delete: 'EXCLUIR' } as const;

export const userActionFormSchema = z
  .object({
    action: z.enum(['suspend', 'reactivate', 'ban', 'delete']),
    reason: z.string().trim().min(8).max(500),
    days: z.number().int().min(suspensionLimits.min).max(suspensionLimits.max),
    confirmation: z.string(),
  })
  .superRefine((values, context) => {
    if (values.action !== 'ban' && values.action !== 'delete') return;
    if (values.confirmation !== confirmationWords[values.action])
      context.addIssue({ code: 'custom', path: ['confirmation'], message: 'confirmation' });
  });

export type UserActionForm = z.infer<typeof userActionFormSchema>;
