import { z } from 'zod';

export const reasonLimits = { min: 8, max: 500 } as const;

export const partnerFormSchema = z.object({
  name: z.string().trim().min(2).max(80),
  url: z.url().refine((value) => value.startsWith('https://')),
});

export const noticeFormSchema = z.object({
  title: z.string().trim().min(3).max(100),
  text: z.string().trim().min(5).max(500),
});

export const flagReasonSchema = z.object({
  reason: z.string().trim().min(reasonLimits.min).max(reasonLimits.max),
});

export type FlagReasonValues = z.infer<typeof flagReasonSchema>;
