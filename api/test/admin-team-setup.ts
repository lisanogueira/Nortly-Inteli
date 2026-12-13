import { staffInvitesKit } from './staff-invites-setup';

export const founderActor = {
  id: 'founder',
  role: 'founder' as const,
  requestId: 'req-team',
};

export function adminTeamKit() {
  return staffInvitesKit();
}
