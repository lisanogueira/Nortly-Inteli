import { z } from 'zod';

export const stickerIdSchema = z.enum([
  'welcome',
  'first-day',
  'fire-week',
  'full-month',
  'first-task',
  'first-try',
  'stage-closed',
  'in-group',
  'first-post',
  'first-simulado',
  'resume',
  'interview',
  'trail-complete',
]);

export const albumSchema = z.object({
  stickers: z.array(
    z.object({
      id: stickerIdSchema,
      group: z.enum(['habit', 'study', 'community', 'ai']),
      unlocked: z.boolean(),
      isNew: z.boolean(),
    }),
  ),
  unlockedCount: z.number(),
  total: z.number(),
});

export type Album = z.output<typeof albumSchema>;

export const shareBodySchema = z.object({ text: z.string() });

export type ShareBody = z.output<typeof shareBodySchema>;

export const shareResultSchema = z.object({ postId: z.string() });

export type ShareResult = z.output<typeof shareResultSchema>;
