import { staffKit } from '../../../test/staff-setup';
import { adminSessionSchema } from '../dtos/admin-session.dto';
import { csrfTokenFor } from '../staff-sessions';
import { GetAdminSessionUseCase } from './get-admin-session.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new GetAdminSessionUseCase(kit.database, kit.staffSessions, kit.mfa, kit.clock);
  return { ...kit, useCase };
}

it('describes an active session with a CSRF token derived from the session token', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id);

  const session = await useCase.execute(issued.token);

  expect(adminSessionSchema.parse(session)).toEqual(session);
  expect(session).toMatchObject({
    stage: 'active',
    member: { id: member.id, name: member.name, email: member.email, role: 'founder' },
    csrfToken: csrfTokenFor(issued.token),
  });
  expect(session.capabilities).toContain('team.manage');
});

it('asks a pending member without a confirmed factor to enroll', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  const session = await useCase.execute(issued.token);

  expect(session).toMatchObject({ stage: 'mfa_enrollment', capabilities: [] });
  expect(session.member.role).toBeNull();
});

it('challenges a pending member with a confirmed factor', async () => {
  const { useCase, addMember, openSession, mfa, clock } = setup();
  const member = await addMember('reviewer');
  mfa.enroll(member.id, clock.now());
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  const session = await useCase.execute(issued.token);

  expect(session.stage).toBe('mfa_challenge');
});

it('rejects a missing or expired session with 401', async () => {
  const { useCase, addMember, openSession, clock } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id);
  clock.advance(31 * 60_000);

  await expect(useCase.execute(undefined)).rejects.toMatchObject({
    code: 'admin_session_expired',
  });
  await expect(useCase.execute(issued.token)).rejects.toMatchObject({
    code: 'admin_session_expired',
  });
});
