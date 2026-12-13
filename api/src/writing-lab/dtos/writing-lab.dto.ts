import { z } from 'zod';

export const createEssaySchema = z.object({
  promptId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120).optional(),
});

export type CreateEssayBody = z.output<typeof createEssaySchema>;

export const saveVersionSchema = z.object({
  text: z.string().trim().min(1).max(8_000),
});

export type SaveVersionBody = z.output<typeof saveVersionSchema>;

export const versionNumberSchema = z.coerce.number().int().min(1).max(10_000);
