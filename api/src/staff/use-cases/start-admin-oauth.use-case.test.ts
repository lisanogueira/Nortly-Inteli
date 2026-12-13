import { idleTx } from '../../../test/fakes/database';
import { FakeOAuthAuthorization } from '../../../test/fakes/oauth-authorization';
import { staffInvitesKit } from '../../../test/staff-invites-setup';
import { adminOAuthStateCookieName } from '../cookies';
import { StartAdminOAuthUseCase } from './start-admin-oauth.use-case';

it('begins the Google flow with the admin callback derived from ADMIN_URL', () => {
  const authorization = new FakeOAuthAuthorization();
  const kit = staffInvitesKit();
  const useCase = new StartAdminOAuthUseCase(
    authorization,
    { ADMIN_URL: 'https://admin.nortly.com.br', ADMIN_GOOGLE_REDIRECT_URI: undefined },
    kit.database,
    kit.invites,
    kit.clock,
  );

  const attempt = useCase.execute();

  expect(authorization.providers).toEqual(['google']);
  expect(authorization.flows).toEqual([
    {
      redirectUri: 'https://admin.nortly.com.br/api/admin/auth/google/callback',
      stateCookieName: adminOAuthStateCookieName,
    },
  ]);
  expect(attempt.cookie.name).toBe('nortly_admin_oauth');
});

it('prefers ADMIN_GOOGLE_REDIRECT_URI when configured', () => {
  const authorization = new FakeOAuthAuthorization();
  const kit = staffInvitesKit();
  const useCase = new StartAdminOAuthUseCase(
    authorization,
    {
      ADMIN_URL: 'https://admin.nortly.com.br',
      ADMIN_GOOGLE_REDIRECT_URI: 'https://api.nortly.com.br/admin/auth/google/callback',
    },
    kit.database,
    kit.invites,
    kit.clock,
  );

  useCase.execute();

  expect(authorization.flows[0]?.redirectUri).toBe(
    'https://api.nortly.com.br/admin/auth/google/callback',
  );
});

function withInvite() {
  const authorization = new FakeOAuthAuthorization();
  const kit = staffInvitesKit();
  const useCase = new StartAdminOAuthUseCase(
    authorization,
    { ADMIN_URL: 'https://admin.nortly.com.br', ADMIN_GOOGLE_REDIRECT_URI: undefined },
    kit.database,
    kit.invites,
    kit.clock,
  );
  return { ...kit, authorization, useCase };
}

async function inviteToken(kit: ReturnType<typeof withInvite>): Promise<string> {
  await kit.invites.create(
    idleTx,
    { email: 'nova@nortly.dev', role: 'reviewer', createdBy: 'founder' },
    kit.clock.now(),
  );
  const text = kit.outboxMessages.messages.at(-1)?.text ?? '';
  return /token=([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? '';
}

it('keeps a valid invite in a short-lived admin cookie next to the state cookie', async () => {
  const kit = withInvite();
  const token = await inviteToken(kit);

  const { attempt, inviteCookie } = await kit.useCase.executeWithInvite(token);

  expect(attempt.cookie.name).toBe('nortly_admin_oauth');
  expect(inviteCookie).toMatchObject({
    name: 'nortly_admin_invite',
    value: token,
    options: { httpOnly: true, path: '/api/admin/auth/google', maxAge: 600 },
  });
});

it('refuses an unknown or revoked invite before leaving for Google', async () => {
  const kit = withInvite();
  const token = await inviteToken(kit);
  await expect(kit.useCase.executeWithInvite('unknown')).rejects.toMatchObject({
    code: 'invite_invalid',
  });
  const [invite] = await kit.invites.list(idleTx, kit.clock.now());
  await kit.invites.revoke(idleTx, invite?.id ?? '', kit.clock.now());
  await expect(kit.useCase.executeWithInvite(token)).rejects.toMatchObject({
    code: 'invite_invalid',
  });
  expect(kit.authorization.flows).toEqual([]);
});
