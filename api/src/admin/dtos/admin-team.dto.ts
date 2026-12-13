import { z } from 'zod';

const roleSchema = z.enum(['founder', 'reviewer']);

export const inviteViewSchema = z.strictObject({
  id: z.string(),
  email: z.string(),
  role: roleSchema,
  status: z.enum(['pending', 'accepted', 'expired', 'revoked']),
  expiresAt: z.string(),
  delivery: z.enum(['pending', 'sent', 'failed']),
});

export type InviteView = z.output<typeof inviteViewSchema>;

export const inviteIdParamSchema = z.string().min(1).max(64);

export const inviteCreateBodySchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  role: roleSchema,
});

export type InviteCreateBody = z.output<typeof inviteCreateBodySchema>;

export const memberViewSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  status: z.enum(['active', 'revoked']),
  mfaEnrolled: z.boolean(),
  lastActiveAt: z.string().nullable(),
  version: z.number(),
});

export type MemberView = z.output<typeof memberViewSchema>;

export const memberIdParamSchema = z.string().min(1).max(64);

const versionSchema = z.number().int().min(1);
const reasonSchema = z.string().trim().min(8).max(500);

export const memberRoleBodySchema = z.object({ role: roleSchema, version: versionSchema });

export type MemberRoleBody = z.output<typeof memberRoleBodySchema>;

export const memberReasonBodySchema = z.object({ reason: reasonSchema, version: versionSchema });

export type MemberReasonBody = z.output<typeof memberReasonBodySchema>;

export const teamSchema = z.strictObject({
  members: z.array(memberViewSchema),
  invites: z.array(inviteViewSchema),
});

export type Team = z.output<typeof teamSchema>;
