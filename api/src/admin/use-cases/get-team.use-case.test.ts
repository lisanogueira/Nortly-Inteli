import { idleTx } from '../../../test/fakes/database';
import { staffDirectoryKit } from '../../../test/staff-directory-setup';
import { GetTeamUseCase } from './get-team.use-case';

const hour = 3_600_000;

async function setup() {
  const kit = staffDirectoryKit();
  const founder = await kit.addMember('founder');
  const reviewer = await kit.addMember('reviewer');
  const useCase = new GetTeamUseCase(kit.database, kit.clock, kit.directory, kit.invites);
  const invite = (email: string) =>
    kit.invites.create(idleTx, { email, role: 'reviewer', createdBy: founder.id }, kit.clock.now());
  return { ...kit, founder, reviewer, useCase, invite };
}

it('lists members with enrollment, last activity and version', async () => {
  const { useCase, founder, reviewer, enrollTotp, openSession, clock } = await setup();
  enrollTotp(founder.id);
  await openSession(founder.id);
  const { members } = await useCase.execute();
  expect(members.find((member) => member.id === founder.id)).toMatchObject({
    role: 'founder',
    status: 'active',
    mfaEnrolled: true,
    lastActiveAt: clock.now().toISOString(),
    version: 1,
  });
  expect(members.find((member) => member.id === reviewer.id)).toMatchObject({
    mfaEnrolled: false,
    lastActiveAt: null,
  });
});

it('lists invites with the delivery state taken from the outbox', async () => {
  const { useCase, invite, deliverMailOutbox, outboxMessages, clock } = await setup();
  await invite('a@nortly.dev');
  await invite('b@nortly.dev');
  const failing = outboxMessages.messages[1];
  Object.assign(failing ?? {}, { attempts: 99 });
  await deliverMailOutbox.execute(clock.now());
  const { invites } = await useCase.execute();
  expect(invites.map((item) => [item.email, item.delivery]).sort()).toEqual([
    ['a@nortly.dev', 'sent'],
    ['b@nortly.dev', 'pending'],
  ]);
});

it('shows an invite past its expiry as expired by the server clock', async () => {
  const { useCase, invite, clock } = await setup();
  await invite('a@nortly.dev');
  await expect(useCase.execute()).resolves.toMatchObject({ invites: [{ status: 'pending' }] });
  clock.advance(48 * hour);
  await expect(useCase.execute()).resolves.toMatchObject({ invites: [{ status: 'expired' }] });
});

it('lists revoked members and revoked invites too', async () => {
  const { useCase, invite, invites, reviewer, members, clock } = await setup();
  members.revoke(reviewer.id, clock.now());
  const created = await invite('a@nortly.dev');
  await invites.revoke(idleTx, created.id, clock.now());
  const team = await useCase.execute();
  expect(team.members.find((member) => member.id === reviewer.id)?.status).toBe('revoked');
  expect(team.invites[0]?.status).toBe('revoked');
});
