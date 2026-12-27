import { z } from 'zod';
import type { Album } from '../interfaces/album.interface';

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

export const shareResultSchema = z.object({ postId: z.string() });

export const shareFormSchema = z.object({
  text: z.string().trim().min(1, 'Escreva uma mensagem.').max(1000, 'Use até 1.000 caracteres.'),
});

export type ShareFormValues = z.infer<typeof shareFormSchema>;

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
}) satisfies z.ZodType<Album>;
