import { z } from 'zod';

const roleSchema = z.enum(['founder', 'reviewer']);

export const memberDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  status: z.enum(['active', 'revoked']),
  mfaEnrolled: z.boolean(),
  lastActiveAt: z.string().nullable(),
  version: z.number(),
});

export const inviteDtoSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: roleSchema,
  status: z.enum(['pending', 'accepted', 'expired', 'revoked']),
  expiresAt: z.string(),
  delivery: z.enum(['pending', 'sent', 'failed']),
});

export const teamDtoSchema = z.object({
  members: z.array(memberDtoSchema),
  invites: z.array(inviteDtoSchema),
});

export const invitationFormSchema = z.object({
  email: z.email(),
  role: roleSchema,
});

export const memberReasonSchema = z.object({
  reason: z.string().trim().min(8).max(500),
});

export type MemberReasonValues = z.infer<typeof memberReasonSchema>;
