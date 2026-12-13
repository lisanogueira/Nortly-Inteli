import { StaffDirectory } from '../src/staff/staff-directory';
import { staffInvitesKit } from './staff-invites-setup';

export function staffDirectoryKit() {
  const kit = staffInvitesKit();
  const directory = new StaffDirectory(
    kit.members,
    kit.mfa,
    kit.sessions,
    kit.recoveryCodes,
    kit.staffSessions,
  );
  return { ...kit, directory };
}
