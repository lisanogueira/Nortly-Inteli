import { z } from 'zod';

export const groupRoles = [
  'facilitador',
  'guardiao-do-tempo',
  'relator',
  'questionador',
  'solo',
] as const;

export const saveSessionSchema = z.object({
  challengeId: z.string().min(1).max(60),
  role: z.enum(groupRoles),
  ratings: z.record(z.string().min(1).max(40), z.number().int().min(0).max(3)),
  reflection: z.string().trim().max(1500),
});

export type SaveSessionBody = z.infer<typeof saveSessionSchema>;
