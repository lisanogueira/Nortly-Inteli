import { adminOrigin, staffKit } from '../../../test/staff-setup';
import { AdminLogoutUseCase } from './admin-logout.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new AdminLogoutUseCase(
    kit.database,
    kit.staffSessions,
    { ADMIN_ORIGINS: [adminOrigin] },
    kit.clock,
  );
  return { ...kit, useCase };
}

it('revokes a live session when the request comes from an admin origin', async () => {
  const { useCase, addMember, openSession, sessions, clock } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id);

  await useCase.execute({ token: issued.token, origin: adminOrigin });

  expect(sessions.get(issued.session.id)?.revokedAt).toEqual(clock.now());
});

it('refuses to revoke a live session from another origin', async () => {
  const { useCase, addMember, openSession, sessions } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id);

  await expect(
    useCase.execute({ token: issued.token, origin: 'https://evil.example' }),
  ).rejects.toMatchObject({ code: 'origin_not_allowed' });
  await expect(useCase.execute({ token: issued.token, origin: undefined })).rejects.toMatchObject({
    code: 'origin_not_allowed',
  });
  expect(sessions.get(issued.session.id)?.revokedAt).toBeNull();
});

it('revokes an expired session row without checking the origin', async () => {
  const { useCase, addMember, openSession, sessions, clock } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id);
  clock.advance(31 * 60_000);

  await useCase.execute({ token: issued.token, origin: undefined });

  expect(sessions.get(issued.session.id)?.revokedAt).toEqual(clock.now());
});

it('does nothing without a cookie or with an unknown token', async () => {
  const { useCase, addMember, openSession, sessions } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id);

  await useCase.execute({ token: undefined, origin: undefined });
  await useCase.execute({ token: 'desconhecido', origin: undefined });

  expect(sessions.get(issued.session.id)?.revokedAt).toBeNull();
});
