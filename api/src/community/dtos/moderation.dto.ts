import { z } from 'zod';

export const reportBodySchema = z.object({
  targetType: z.enum(['post', 'reply', 'room', 'member']),
  targetId: z.string().min(1),
  reason: z.enum(['spam', 'offensive', 'misinformation', 'inappropriate', 'other']),
});

export type ReportBody = z.output<typeof reportBodySchema>;

export const blockBodySchema = z.object({ userId: z.string().min(1) });

export type BlockBody = z.output<typeof blockBodySchema>;

export const okSchema = z.object({ ok: z.literal(true) });

export type Ok = z.output<typeof okSchema>;
