export type TeamRoleView = 'founder' | 'reviewer';

export interface InviteFacts {
  id: string;
  email: string;
  role: TeamRoleView;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: Date;
  delivery: 'pending' | 'sent' | 'failed';
}

export interface InviteViewModel {
  id: string;
  email: string;
  role: TeamRoleView;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: string;
  delivery: 'pending' | 'sent' | 'failed';
}

export function inviteView(invite: InviteFacts): InviteViewModel {
  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    status: invite.status,
    expiresAt: invite.expiresAt.toISOString(),
    delivery: invite.delivery,
  };
}

export interface MemberFacts {
  id: string;
  name: string;
  email: string;
  role: TeamRoleView;
  status: 'active' | 'revoked';
  mfaEnrolled: boolean;
  lastActiveAt: Date | null;
  version: number;
}

export interface MemberViewModel {
  id: string;
  name: string;
  email: string;
  role: TeamRoleView;
  status: 'active' | 'revoked';
  mfaEnrolled: boolean;
  lastActiveAt: string | null;
  version: number;
}

export function memberView(member: MemberFacts): MemberViewModel {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
    status: member.status,
    mfaEnrolled: member.mfaEnrolled,
    lastActiveAt: member.lastActiveAt?.toISOString() ?? null,
    version: member.version,
  };
}
