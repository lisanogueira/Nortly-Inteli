import { z } from 'zod';

const roleSchema = z.enum(['founder', 'reviewer']);

export const adminSessionDtoSchema = z.object({
  stage: z.enum(['mfa_enrollment', 'mfa_challenge', 'active']),
  member: z.object({
    id: z.string(),
    name: z.string(),
    email: z.email(),
    role: roleSchema.nullable(),
  }),
  capabilities: z.array(z.string()),
  csrfToken: z.string(),
  idleExpiresAt: z.string(),
  absoluteExpiresAt: z.string(),
  recentMfaUntil: z.string().nullable(),
});

export type AdminSessionDto = z.infer<typeof adminSessionDtoSchema>;
