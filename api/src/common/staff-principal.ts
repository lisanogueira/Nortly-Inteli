import { z } from 'zod';
import { UnauthorizedError } from './app-error';
import type { PrincipalContext } from './principal-context';

export const staffCapabilities = [
  'overview.read',
  'mentorship.decide',
  'trail-proposal.decide',
  'catalog.edit',
  'case.decide',
  'case.suspend',
  'account.manage',
  'account.destroy',
  'settings.manage',
  'team.manage',
  'audit.read',
] as const;

export type StaffCapability = (typeof staffCapabilities)[number];

export const staffRoles = ['founder', 'reviewer'] as const;

export type StaffRole = (typeof staffRoles)[number];

export const staffStages = ['mfa_pending', 'active'] as const;

export type StaffStage = (typeof staffStages)[number];

export interface StaffPrincipal {
  memberId: string;
  role: StaffRole;
  sessionId: string;
  stage: StaffStage;
}

const staffKey = 'staff';

const staffPrincipalSchema = z.object({
  memberId: z.string(),
  role: z.enum(staffRoles),
  sessionId: z.string(),
  stage: z.enum(staffStages),
});

export function setStaffPrincipal(cls: PrincipalContext, principal: StaffPrincipal): void {
  cls.set(staffKey, principal);
}

export function findStaffPrincipal(cls: PrincipalContext): StaffPrincipal | null {
  if (!cls.isActive()) return null;
  const value: unknown = cls.get(staffKey);
  const parsed = staffPrincipalSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function getStaffPrincipal(cls: PrincipalContext): StaffPrincipal {
  const principal = findStaffPrincipal(cls);
  if (!principal) {
    throw new UnauthorizedError('admin_session_expired', 'Admin session required');
  }
  return principal;
}
