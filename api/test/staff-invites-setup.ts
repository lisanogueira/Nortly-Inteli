import type { Env } from '../src/config/env';
import { StaffInvites } from '../src/staff/staff-invites';
import { FakeStaffInviteRepository } from './fakes/staff-invite-repository';
import { mailKit } from './mail-setup';
import { staffKit } from './staff-setup';

export const inviteAdminUrl = 'https://admin.nortly.dev';

export function staffInvitesKit(nodeEnv: Env['NODE_ENV'] = 'test') {
  const staff = staffKit();
  const mail = mailKit(nodeEnv);
  const inviteRows = new FakeStaffInviteRepository();
  const invites = new StaffInvites(inviteRows, staff.members, mail.mailOutbox, mail.mailer, {
    ADMIN_URL: inviteAdminUrl,
    NODE_ENV: nodeEnv,
  });
  const clock = staff.clock;
  return { ...staff, ...mail, clock, inviteRows, invites };
}
