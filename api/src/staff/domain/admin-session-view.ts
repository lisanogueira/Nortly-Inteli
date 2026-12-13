import type { StaffCapability, StaffRole, StaffStage } from '../../common/staff-principal';
import { capabilitiesFor } from './capabilities';
import { idleExpiresAt, recentMfaUntil } from './session-expiry';

export type AdminSessionViewStage = 'mfa_enrollment' | 'mfa_challenge' | 'active';

export interface AdminSessionSource {
  session: {
    stage: StaffStage;
    lastActivityAt: Date;
    absoluteExpiresAt: Date;
    mfaVerifiedAt: Date | null;
  };
  member: { id: string; name: string; email: string; role: StaffRole };
  mfaEnrolled: boolean;
  csrfToken: string;
}

export interface AdminSessionView {
  stage: AdminSessionViewStage;
  member: { id: string; name: string; email: string; role: StaffRole | null };
  capabilities: StaffCapability[];
  csrfToken: string;
  idleExpiresAt: string;
  absoluteExpiresAt: string;
  recentMfaUntil: string | null;
}

function pendingStage(mfaEnrolled: boolean): AdminSessionViewStage {
  return mfaEnrolled ? 'mfa_challenge' : 'mfa_enrollment';
}

export function adminSessionView(source: AdminSessionSource): AdminSessionView {
  const { session, member } = source;
  const active = session.stage === 'active';
  const recentUntil = recentMfaUntil(session.mfaVerifiedAt);
  return {
    stage: active ? 'active' : pendingStage(source.mfaEnrolled),
    member: {
      id: member.id,
      name: member.name,
      email: member.email,
      role: active ? member.role : null,
    },
    capabilities: active ? capabilitiesFor(member.role) : [],
    csrfToken: source.csrfToken,
    idleExpiresAt: idleExpiresAt(session).toISOString(),
    absoluteExpiresAt: session.absoluteExpiresAt.toISOString(),
    recentMfaUntil: recentUntil === null ? null : recentUntil.toISOString(),
  };
}
