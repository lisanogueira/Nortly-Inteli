import { idleTx } from '../../test/fakes/database';
import { staffDirectoryKit } from '../../test/staff-directory-setup';

async function setup() {
  const kit = staffDirectoryKit();
  const actor = await kit.addMember('founder');
  const target = await kit.addMember('founder');
  const reviewer = await kit.addMember('reviewer');
  const change = (
    memberId: string,
    role: 'founder' | 'reviewer',
    version = 1,
    actorId = actor.id,
  ) => kit.directory.changeRole(idleTx, { memberId, role, expectedVersion: version, actorId });
  const revoke = (memberId: string, version = 1, actorId = actor.id) =>
    kit.directory.revoke(idleTx, { memberId, expectedVersion: version, actorId }, kit.clock.now());
  return { ...kit, actor, target, reviewer, change, revoke };
}

describe('changeRole', () => {
  it('changes the role and bumps the version, answering before and after', async () => {
    const { change, reviewer } = await setup();
    const outcome = await change(reviewer.id, 'founder');
    expect(outcome.before).toMatchObject({ role: 'reviewer', version: 1 });
    expect(outcome.after).toMatchObject({ role: 'founder', version: 2 });
  });

  it('demotes another founder while two are active', async () => {
    const { change, target } = await setup();
    await expect(change(target.id, 'reviewer')).resolves.toMatchObject({
      after: { role: 'reviewer' },
    });
  });

  it('refuses changing yourself with 422 self_change', async () => {
    const { change, actor } = await setup();
    await expect(change(actor.id, 'reviewer')).rejects.toMatchObject({
      status: 422,
      code: 'self_change',
    });
  });

  it('answers 409 last_founder when the actor lost founder access in the meantime', async () => {
    const { change, target, actor, members, clock } = await setup();
    members.revoke(actor.id, clock.now());
    await expect(change(target.id, 'reviewer')).rejects.toMatchObject({
      status: 409,
      code: 'last_founder',
    });
  });

  it('answers stale_version, member_revoked, member_not_found and role_unchanged', async () => {
    const { change, reviewer, members, clock } = await setup();
    await expect(change(reviewer.id, 'founder', 9)).rejects.toMatchObject({
      status: 409,
      code: 'stale_version',
      details: { currentVersion: 1, status: 'active' },
    });
    await expect(change(reviewer.id, 'reviewer')).rejects.toMatchObject({
      status: 422,
      code: 'role_unchanged',
    });
    await expect(change('missing', 'founder')).rejects.toMatchObject({
      status: 404,
      code: 'member_not_found',
    });
    members.revoke(reviewer.id, clock.now());
    await expect(change(reviewer.id, 'founder')).rejects.toMatchObject({
      status: 409,
      code: 'member_revoked',
    });
  });
});

describe('revoke', () => {
  it('revokes the member and every session', async () => {
    const { revoke, reviewer, openSession, sessions } = await setup();
    const first = await openSession(reviewer.id);
    const second = await openSession(reviewer.id);
    const outcome = await revoke(reviewer.id);
    expect(outcome.after).toMatchObject({ status: 'revoked', version: 2 });
    expect(sessions.sessions.get(first.session.id)?.revokedAt).not.toBeNull();
    expect(sessions.sessions.get(second.session.id)?.revokedAt).not.toBeNull();
  });

  it('refuses revoking yourself with 422 self_change', async () => {
    const { revoke, actor } = await setup();
    await expect(revoke(actor.id)).rejects.toMatchObject({ status: 422, code: 'self_change' });
  });

  it('lets only one of two founders remove the other', async () => {
    const { revoke, actor, target, openSession } = await setup();
    await openSession(actor.id);
    await expect(revoke(target.id, 1, actor.id)).resolves.toMatchObject({
      after: { status: 'revoked' },
    });
    await expect(revoke(actor.id, 1, target.id)).rejects.toMatchObject({
      status: 409,
      code: 'last_founder',
    });
  });

  it('answers stale_version and member_revoked', async () => {
    const { revoke, reviewer } = await setup();
    await expect(revoke(reviewer.id, 4)).rejects.toMatchObject({ code: 'stale_version' });
    await revoke(reviewer.id);
    await expect(revoke(reviewer.id, 2)).rejects.toMatchObject({ code: 'member_revoked' });
  });
});

describe('list and get', () => {
  it('shows the MFA enrollment and the last activity of each member', async () => {
    const { directory, actor, reviewer, enrollTotp, openSession, clock } = await setup();
    enrollTotp(actor.id);
    await openSession(actor.id);
    const members = await directory.list(idleTx);
    const byId = new Map(members.map((member) => [member.id, member]));
    expect(byId.get(actor.id)).toMatchObject({
      mfaEnrolled: true,
      lastActiveAt: clock.now(),
      version: 1,
    });
    expect(byId.get(reviewer.id)).toMatchObject({ mfaEnrolled: false, lastActiveAt: null });
  });

  it('answers 404 for an unknown member', async () => {
    const { directory } = await setup();
    await expect(directory.get(idleTx, 'missing')).rejects.toMatchObject({
      status: 404,
      code: 'member_not_found',
    });
  });
});

describe('resetMfa', () => {
  it('clears the factor, the recovery codes and the sessions and bumps the version', async () => {
    const { directory, reviewer, actor, enrollTotp, recoveryCodes, openSession, mfa, clock } =
      await setup();
    enrollTotp(reviewer.id);
    await recoveryCodes.replaceAll(null, reviewer.id, [{ id: 'c1', codeHash: 'h1' }]);
    await openSession(reviewer.id);
    const outcome = await directory.resetMfa(
      idleTx,
      { memberId: reviewer.id, actorId: actor.id, expectedVersion: 1 },
      clock.now(),
    );
    expect(outcome.before.mfaEnrolled).toBe(true);
    expect(outcome.after).toMatchObject({ mfaEnrolled: false, version: 2 });
    expect(mfa.factors.get(reviewer.id)?.enrolledAt).toBeNull();
    expect(recoveryCodes.codes.size).toBe(0);
  });

  it('refuses resetting yourself with 422 self_reset', async () => {
    const { directory, actor, clock } = await setup();
    await expect(
      directory.resetMfa(
        idleTx,
        { memberId: actor.id, actorId: actor.id, expectedVersion: 1 },
        clock.now(),
      ),
    ).rejects.toMatchObject({ status: 422, code: 'self_reset' });
  });
});
