export type AdminRole = 'founder' | 'reviewer';

export type AdminSessionStage = 'mfa_enrollment' | 'mfa_challenge' | 'active';

export interface AdminSession {
  stage: AdminSessionStage;
  memberId: string;
  name: string;
  email: string;
  role: AdminRole | null;
  capabilities: string[];
  idleExpiresAt: string;
  absoluteExpiresAt: string;
  recentMfaUntil: string | null;
}
