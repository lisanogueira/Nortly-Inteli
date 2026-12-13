export type TeamRole = 'founder' | 'reviewer';
export type MemberStatus = 'active' | 'revoked';
export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export type InviteDelivery = 'pending' | 'sent' | 'failed';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  status: MemberStatus;
  mfaEnrolled: boolean;
  lastActiveAt: string | null;
  version: number;
}

export interface TeamInvite {
  id: string;
  email: string;
  role: TeamRole;
  status: InviteStatus;
  expiresAt: string;
  delivery: InviteDelivery;
}

export interface Team {
  members: TeamMember[];
  invites: TeamInvite[];
}

export interface InvitationValues {
  email: string;
  role: TeamRole;
}

export type TeamDialog =
  | { kind: 'invite' }
  | { kind: 'role'; member: TeamMember; role: TeamRole }
  | { kind: 'revoke'; member: TeamMember }
  | { kind: 'mfa_reset'; member: TeamMember };

export type TeamRequest =
  | { kind: 'invite'; values: InvitationValues }
  | { kind: 'resend'; invite: TeamInvite }
  | { kind: 'revoke_invite'; invite: TeamInvite }
  | { kind: 'role'; member: TeamMember; role: TeamRole }
  | { kind: 'revoke'; member: TeamMember; reason: string }
  | { kind: 'mfa_reset'; member: TeamMember; reason: string };
