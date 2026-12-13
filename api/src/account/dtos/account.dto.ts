import { z } from 'zod';

export const accountInfoSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  provider: z.enum(['email', 'google', 'github']),
  passwordChangedAt: z.string().nullable(),
  blocked: z.array(z.object({ id: z.string(), name: z.string() })),
  savedResults: z.object({ resume: z.number(), interview: z.number() }),
});

export type AccountInfo = z.output<typeof accountInfoSchema>;

export const deleteAccountBodySchema = z.object({ confirmation: z.string() });

export type DeleteAccountBody = z.output<typeof deleteAccountBodySchema>;

export const deleteAccountResultSchema = z.object({
  ok: z.literal(true),
  purgeWithinDays: z.number(),
});

export type DeleteAccountResult = z.output<typeof deleteAccountResultSchema>;

export const okSchema = z.object({ ok: z.literal(true) });

export type Ok = z.output<typeof okSchema>;
