import { z } from 'zod';
import { staffCapabilities, staffRoles } from '../../common/staff-principal';

export const adminSessionSchema = z.strictObject({
  stage: z.enum(['mfa_enrollment', 'mfa_challenge', 'active']),
  member: z.strictObject({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    role: z.enum(staffRoles).nullable(),
  }),
  capabilities: z.array(z.enum(staffCapabilities)),
  csrfToken: z.string(),
  idleExpiresAt: z.iso.datetime(),
  absoluteExpiresAt: z.iso.datetime(),
  recentMfaUntil: z.iso.datetime().nullable(),
});

export type AdminSession = z.output<typeof adminSessionSchema>;

export interface AdminLogoutResponse {
  ok: true;
}
