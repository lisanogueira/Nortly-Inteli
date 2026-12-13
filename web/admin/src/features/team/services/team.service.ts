import { adminHttp } from '@admin/shared/lib/http';
import { inviteDtoSchema, memberDtoSchema, teamDtoSchema } from '../schemas/team.schema';
import type {
  InvitationValues,
  Team,
  TeamInvite,
  TeamMember,
  TeamRole,
} from '../interfaces/team.interface';

const headers = (key: string) => ({ headers: { 'Idempotency-Key': key } });

const statusRank = { pending: 0, expired: 1, accepted: 2, revoked: 3 } as const;

export const teamService = {
  get: async (): Promise<Team> => {
    const result = await adminHttp.get<unknown>('/team');
    const dto = teamDtoSchema.parse(result.data);
    return {
      members: dto.members,
      invites: [...dto.invites].sort(
        (first, second) => statusRank[first.status] - statusRank[second.status],
      ),
    };
  },
  invite: async (values: InvitationValues, key: string): Promise<TeamInvite> => {
    const result = await adminHttp.post<unknown>('/team/invites', values, headers(key));
    return inviteDtoSchema.parse(result.data);
  },
  resendInvite: async (inviteId: string, key: string): Promise<TeamInvite> => {
    const result = await adminHttp.post<unknown>(
      `/team/invites/${inviteId}/resend`,
      undefined,
      headers(key),
    );
    return inviteDtoSchema.parse(result.data);
  },
  revokeInvite: async (inviteId: string, key: string): Promise<TeamInvite> => {
    const result = await adminHttp.post<unknown>(
      `/team/invites/${inviteId}/revoke`,
      undefined,
      headers(key),
    );
    return inviteDtoSchema.parse(result.data);
  },
  changeRole: async (member: TeamMember, role: TeamRole, key: string): Promise<TeamMember> => {
    const result = await adminHttp.put<unknown>(
      `/team/members/${member.id}/role`,
      { role, version: member.version },
      headers(key),
    );
    return memberDtoSchema.parse(result.data);
  },
  revokeMember: async (member: TeamMember, reason: string, key: string): Promise<TeamMember> => {
    const result = await adminHttp.post<unknown>(
      `/team/members/${member.id}/revoke`,
      { reason, version: member.version },
      headers(key),
    );
    return memberDtoSchema.parse(result.data);
  },
  resetMfa: async (member: TeamMember, reason: string, key: string): Promise<TeamMember> => {
    const result = await adminHttp.post<unknown>(
      `/team/members/${member.id}/mfa-reset`,
      { reason, version: member.version },
      headers(key),
    );
    return memberDtoSchema.parse(result.data);
  },
};
