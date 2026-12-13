import { createTestApp, type TestApp } from '../../test/app';
import { parseSetCookie } from '../../test/cookies';
import { FakeOAuthAuthorization, fakeOAuthState } from '../../test/fakes/oauth-authorization';
import { founderAgent } from '../../test/staff';
import { OAUTH_AUTHORIZATION_PROVIDER } from '../auth';
import { DatabaseService } from '../database/database.service';

const adminUrl = 'http://127.0.0.1:5181';

let testApp: TestApp;
let authorization: FakeOAuthAuthorization;

beforeEach(async () => {
  authorization = new FakeOAuthAuthorization();
  testApp = await createTestApp({
    overrides: [{ provide: OAUTH_AUTHORIZATION_PROVIDER, useValue: authorization }],
  });
});

afterEach(async () => {
  await testApp.close();
});

function database() {
  return testApp.app.get(DatabaseService);
}

async function sendInvite(email = 'nova@nortly.dev', role = 'reviewer'): Promise<string> {
  const founder = await founderAgent(testApp);
  await founder
    .mutate('post', '/admin/team/invites')
    .set('Idempotency-Key', `invite-${email.length}-${role.length}-key`)
    .send({ email, role })
    .expect(200);
  const mails = await database().transaction((tx) =>
    tx.mailOutbox.findMany({ orderBy: { createdAt: 'desc' } }),
  );
  return /token=([A-Za-z0-9_-]+)/.exec(mails[0]?.text ?? '')?.[1] ?? '';
}

function start(token: string) {
  return testApp.request().get('/admin/auth/google/start').query({ invite: token });
}

function callback(token: string | null) {
  const cookies = [`nortly_admin_oauth=${fakeOAuthState}`];
  if (token !== null) cookies.push(`nortly_admin_invite=${token}`);
  return testApp
    .request()
    .get('/admin/auth/google/callback')
    .query({ code: 'code-1', state: fakeOAuthState })
    .set('Cookie', cookies.join('; '));
}

describe('GET /admin/auth/google/start?invite=', () => {
  it('keeps the invite in a short-lived cookie next to the state cookie', async () => {
    const token = await sendInvite();
    const res = await start(token).expect(302);
    expect(res.headers['location']).toContain('https://accounts.google.test/authorize');
    expect(parseSetCookie(res)['nortly_admin_invite']).toMatchObject({
      value: token,
      httpOnly: true,
      path: '/api/admin/auth/google',
      maxAge: 600,
    });
  });

  it('sends an unknown invite to /entrar?erro=convite_invalido without Google', async () => {
    const res = await start('unknown-token').expect(302);
    expect(res.headers['location']).toBe(`${adminUrl}/entrar?erro=convite_invalido`);
    expect(authorization.flows).toEqual([]);
  });
});

describe('GET /admin/auth/google/callback with an invite', () => {
  it('creates the member and opens an mfa_pending session that cannot operate yet', async () => {
    const token = await sendInvite();
    authorization.profile = { subject: 'google-7', email: 'Nova@Nortly.dev', name: 'Nova' };
    const res = await callback(token).expect(302);
    expect(res.headers['location']).toBe(`${adminUrl}/entrar/segundo-fator`);
    expect(parseSetCookie(res)['nortly_admin_invite']).toMatchObject({ value: '', maxAge: 0 });
    const session = parseSetCookie(res)['nortly_admin_session']?.value ?? '';
    const member = await database().transaction((tx) =>
      tx.staffMember.findUniqueOrThrow({ where: { email: 'nova@nortly.dev' } }),
    );
    expect(member).toMatchObject({ role: 'reviewer', status: 'active', googleSubject: 'google-7' });
    await testApp
      .request()
      .get('/admin/mentorships')
      .set('Cookie', `nortly_admin_session=${session}`)
      .expect(403)
      .expect((response) => {
        expect(response.body).toMatchObject({ code: 'mfa_required' });
      });
  });

  it('refuses a different Google e-mail with convite_email and keeps the invite usable', async () => {
    const token = await sendInvite();
    authorization.profile = { subject: 'google-7', email: 'outra@gmail.com', name: 'Outra' };
    const res = await callback(token).expect(302);
    expect(res.headers['location']).toBe(`${adminUrl}/entrar?erro=convite_email`);
    expect(parseSetCookie(res)['nortly_admin_session']).toBeUndefined();
    const invite = await database().transaction((tx) => tx.staffInvite.findFirstOrThrow());
    expect(invite.acceptedAt).toBeNull();
    authorization.profile = { subject: 'google-7', email: 'nova@nortly.dev', name: 'Nova' };
    const retry = await callback(token).expect(302);
    expect(retry.headers['location']).toBe(`${adminUrl}/entrar/segundo-fator`);
  });

  it('refuses a used, an expired and a revoked invite with convite_invalido', async () => {
    const used = await sendInvite('usado@nortly.dev');
    authorization.profile = { subject: 'google-1', email: 'usado@nortly.dev', name: 'Usado' };
    await callback(used).expect(302);
    const again = await callback(used).expect(302);
    expect(again.headers['location']).toBe(`${adminUrl}/entrar?erro=convite_invalido`);

    const expired = await sendInvite('expirado@nortly.dev');
    await database().transaction((tx) =>
      tx.staffInvite.updateMany({
        where: { email: 'expirado@nortly.dev' },
        data: { expiresAt: new Date(Date.now() - 1000) },
      }),
    );
    authorization.profile = { subject: 'google-2', email: 'expirado@nortly.dev', name: 'E' };
    const late = await callback(expired).expect(302);
    expect(late.headers['location']).toBe(`${adminUrl}/entrar?erro=convite_invalido`);

    const revoked = await sendInvite('revogado@nortly.dev');
    await database().transaction((tx) =>
      tx.staffInvite.updateMany({
        where: { email: 'revogado@nortly.dev' },
        data: { revokedAt: new Date() },
      }),
    );
    authorization.profile = { subject: 'google-3', email: 'revogado@nortly.dev', name: 'R' };
    const gone = await callback(revoked).expect(302);
    expect(gone.headers['location']).toBe(`${adminUrl}/entrar?erro=convite_invalido`);
  });

  it('a resent invite kills the token of the first mail', async () => {
    const first = await sendInvite();
    const founder = await founderAgent(testApp, { email: 'segundo@nortly.dev' });
    const invite = await database().transaction((tx) => tx.staffInvite.findFirstOrThrow());
    await founder
      .mutate('post', `/admin/team/invites/${invite.id}/resend`)
      .set('Idempotency-Key', 'resend-key-0001')
      .expect(200);
    authorization.profile = { subject: 'google-7', email: 'nova@nortly.dev', name: 'Nova' };
    const res = await callback(first).expect(302);
    expect(res.headers['location']).toBe(`${adminUrl}/entrar?erro=convite_invalido`);
  });
});
