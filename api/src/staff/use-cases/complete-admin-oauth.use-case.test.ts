import { idleTx } from '../../../test/fakes/database';
import { FakeOAuthAuthorization, fakeOAuthState } from '../../../test/fakes/oauth-authorization';
import { staffInvitesKit } from '../../../test/staff-invites-setup';
import { hashToken } from '../../common/ids';
import { adminOAuthStateCookieName } from '../cookies';
import {
  CompleteAdminOAuthUseCase,
  type CompleteAdminOAuthInput,
} from './complete-admin-oauth.use-case';

const env = { ADMIN_URL: 'http://127.0.0.1:5181', ADMIN_GOOGLE_REDIRECT_URI: undefined };

function setup() {
  const kit = staffInvitesKit();
  const authorization = new FakeOAuthAuthorization();
  const useCase = new CompleteAdminOAuthUseCase(
    kit.database,
    authorization,
    kit.members,
    kit.staffSessions,
    kit.auditTrail,
    env,
    kit.clock,
    kit.invites,
  );
  return { ...kit, authorization, useCase };
}

const input: CompleteAdminOAuthInput = {
  code: 'code-1',
  state: fakeOAuthState,
  cookieValue: fakeOAuthState,
  providerError: null,
  requestId: 'req-1',
};

it('binds the Google subject on the first sign in and opens an mfa_pending session', async () => {
  const { useCase, authorization, addMember, members, sessions, audits, clock } = setup();
  const member = await addMember('founder');
  authorization.profile = {
    subject: 'google-1',
    email: ` ${member.email.toUpperCase()} `,
    name: 'X',
  };

  const signedIn = await useCase.execute(input);

  expect(members.members.get(member.id)?.googleSubject).toBe('google-1');
  const [session] = [...sessions.sessions.values()];
  expect(session).toMatchObject({
    memberId: member.id,
    stage: 'mfa_pending',
    tokenHash: hashToken(signedIn.token),
    lastActivityAt: clock.now(),
  });
  expect(audits.actions()).toEqual(['staff.signed_in']);
  expect(audits.events[0]).toMatchObject({
    actorId: member.id,
    actorRole: 'founder',
    targetType: 'staff_member',
    targetId: member.id,
    requestId: 'req-1',
  });
});

it('uses the admin Google flow', async () => {
  const { useCase, authorization, addMember } = setup();
  const member = await addMember('reviewer');
  authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

  await useCase.execute(input);

  expect(authorization.providers).toEqual(['google']);
  expect(authorization.flows).toEqual([
    {
      redirectUri: 'http://127.0.0.1:5181/api/admin/auth/google/callback',
      stateCookieName: adminOAuthStateCookieName,
    },
  ]);
});

it('matches a bound member by subject even when the Google e-mail changed', async () => {
  const { useCase, authorization, addMember, members, database, sessions } = setup();
  const member = await addMember('reviewer');
  await database.transaction((tx) => members.bindGoogleSubject(tx, member.id, 'google-1'));
  authorization.profile = { subject: 'google-1', email: 'outro@gmail.com', name: 'X' };

  await useCase.execute(input);

  expect([...sessions.sessions.values()].map((row) => row.memberId)).toEqual([member.id]);
});

async function expectDenied(
  useCase: CompleteAdminOAuthUseCase,
  sessions: { sessions: Map<string, unknown> },
  audits: { actions(): string[] },
  override: Partial<CompleteAdminOAuthInput> = {},
): Promise<void> {
  await expect(useCase.execute({ ...input, ...override })).rejects.toMatchObject({
    code: 'admin_access_denied',
  });
  expect(sessions.sessions.size).toBe(0);
  expect(audits.actions()).toEqual([]);
}

it('denies an e-mail without a staff member', async () => {
  const { useCase, authorization, sessions, audits } = setup();
  authorization.profile = { subject: 'google-1', email: 'ninguem@gmail.com', name: 'X' };

  await expectDenied(useCase, sessions, audits);
});

it('denies a member already bound to another Google subject', async () => {
  const { useCase, authorization, addMember, members, database, sessions, audits } = setup();
  const member = await addMember('founder');
  await database.transaction((tx) => members.bindGoogleSubject(tx, member.id, 'google-1'));
  authorization.profile = { subject: 'google-2', email: member.email, name: 'X' };

  await expectDenied(useCase, sessions, audits);
  expect(members.members.get(member.id)?.googleSubject).toBe('google-1');
});

it('denies a revoked member without binding the subject', async () => {
  const { useCase, authorization, addMember, members, sessions, audits, clock } = setup();
  const member = await addMember('founder');
  members.revoke(member.id, clock.now());
  authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

  await expectDenied(useCase, sessions, audits);
  expect(members.members.get(member.id)?.googleSubject).toBeNull();
});

it('denies when the provider reports an error', async () => {
  const { useCase, authorization, addMember, sessions, audits } = setup();
  const member = await addMember('founder');
  authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

  await expectDenied(useCase, sessions, audits, { providerError: 'access_denied' });
  expect(authorization.flows).toEqual([]);
});

it('propagates a failed authorization without opening a session', async () => {
  const { useCase, authorization, addMember, sessions } = setup();
  const member = await addMember('founder');
  authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

  await expect(useCase.execute({ ...input, cookieValue: undefined })).rejects.toMatchObject({
    code: 'oauth_failed',
  });
  expect(sessions.sessions.size).toBe(0);
});

it('clears the state cookie on the admin callback path', () => {
  const { useCase } = setup();

  expect(useCase.stateCookieOptions()).toMatchObject({ path: '/api/admin/auth/google', maxAge: 0 });
});

const hour = 3_600_000;

async function invitation(kit: ReturnType<typeof setup>, email = 'nova@nortly.dev') {
  const invite = await kit.invites.create(
    idleTx,
    { email, role: 'reviewer', createdBy: 'founder' },
    kit.clock.now(),
  );
  const text = kit.outboxMessages.messages.at(-1)?.text ?? '';
  const token = /token=([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? '';
  return { invite, token };
}

describe('accepting an invite', () => {
  it('creates the member with the invited role, binds Google and opens mfa_pending', async () => {
    const kit = setup();
    const { invite, token } = await invitation(kit);
    kit.authorization.profile = { subject: 'google-9', email: ' Nova@Nortly.dev ', name: 'Nova' };

    const signedIn = await kit.useCase.execute({ ...input, inviteToken: token });

    const member = [...kit.members.members.values()].find((row) => row.email === 'nova@nortly.dev');
    expect(member).toMatchObject({
      name: 'Nova',
      role: 'reviewer',
      status: 'active',
      googleSubject: 'google-9',
    });
    expect(kit.inviteRows.invites.get(invite.id)?.acceptedAt).toEqual(kit.clock.now());
    expect([...kit.sessions.sessions.values()]).toMatchObject([
      { memberId: member?.id, stage: 'mfa_pending', tokenHash: hashToken(signedIn.token) },
    ]);
    expect(kit.audits.actions()).toEqual(['team.invite_accepted', 'staff.signed_in']);
  });

  it('refuses another Google e-mail and leaves the invite intact', async () => {
    const kit = setup();
    const { invite, token } = await invitation(kit);
    kit.authorization.profile = { subject: 'google-9', email: 'outra@gmail.com', name: 'X' };

    await expect(kit.useCase.execute({ ...input, inviteToken: token })).rejects.toMatchObject({
      code: 'invite_email_mismatch',
    });

    expect(kit.members.members.size).toBe(0);
    expect(kit.inviteRows.invites.get(invite.id)?.acceptedAt).toBeNull();
    expect(kit.sessions.sessions.size).toBe(0);
  });

  it('refuses a used invite', async () => {
    const kit = setup();
    const { token } = await invitation(kit);
    kit.authorization.profile = { subject: 'google-9', email: 'nova@nortly.dev', name: 'Nova' };
    await kit.useCase.execute({ ...input, inviteToken: token });
    kit.authorization.profile = { subject: 'google-9', email: 'nova@nortly.dev', name: 'Nova' };

    await expect(kit.useCase.execute({ ...input, inviteToken: token })).rejects.toMatchObject({
      code: 'invite_invalid',
    });
    expect(kit.members.members.size).toBe(1);
  });

  it('refuses an expired, a revoked and an unknown invite', async () => {
    const kit = setup();
    kit.authorization.profile = { subject: 'google-9', email: 'nova@nortly.dev', name: 'Nova' };
    const expired = await invitation(kit);
    kit.clock.advance(48 * hour);
    await expect(
      kit.useCase.execute({ ...input, inviteToken: expired.token }),
    ).rejects.toMatchObject({ code: 'invite_invalid' });
    const revoked = await invitation(kit);
    await kit.invites.revoke(idleTx, revoked.invite.id, kit.clock.now());
    await expect(
      kit.useCase.execute({ ...input, inviteToken: revoked.token }),
    ).rejects.toMatchObject({ code: 'invite_invalid' });
    await expect(kit.useCase.execute({ ...input, inviteToken: 'unknown' })).rejects.toMatchObject({
      code: 'invite_invalid',
    });
    expect(kit.members.members.size).toBe(0);
  });

  it('refuses the token of a replaced invite after resend', async () => {
    const kit = setup();
    const { invite, token } = await invitation(kit);
    await kit.invites.resend(idleTx, invite.id, kit.clock.now());
    kit.authorization.profile = { subject: 'google-9', email: 'nova@nortly.dev', name: 'Nova' };

    await expect(kit.useCase.execute({ ...input, inviteToken: token })).rejects.toMatchObject({
      code: 'invite_invalid',
    });
  });

  it('refuses a Google account already bound to another member', async () => {
    const kit = setup();
    const { token } = await invitation(kit);
    const other = await kit.addMember('founder');
    await kit.database.transaction((tx) => kit.members.bindGoogleSubject(tx, other.id, 'google-9'));
    kit.authorization.profile = { subject: 'google-9', email: 'nova@nortly.dev', name: 'Nova' };

    await expect(kit.useCase.execute({ ...input, inviteToken: token })).rejects.toMatchObject({
      code: 'invite_invalid',
    });
  });
});
