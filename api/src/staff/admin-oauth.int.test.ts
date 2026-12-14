import { createTestApp, type TestApp } from '../../test/app';
import { parseSetCookie } from '../../test/cookies';
import { FakeOAuthAuthorization, fakeOAuthState } from '../../test/fakes/oauth-authorization';
import { createStaffMember, revokeStaffMember } from '../../test/staff';
import { OAUTH_AUTHORIZATION_PROVIDER } from '../auth';
import { hashToken } from '../common/ids';
import { DatabaseService } from '../database/database.service';

const adminUrl = 'http://127.0.0.1:5181';
const deniedUrl = `${adminUrl}/entrar?erro=acesso_negado`;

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

function callback(cookies: string[] = [`nortly_admin_oauth=${fakeOAuthState}`]) {
  return testApp
    .request()
    .get('/admin/auth/google/callback')
    .query({ code: 'code-1', state: fakeOAuthState })
    .set('Cookie', cookies.join('; '));
}

async function sessionCount(): Promise<number> {
  return database().transaction((tx) => tx.staffSession.count());
}

describe('GET /admin/auth/google/start', () => {
  it('redirects to Google with the admin state cookie', async () => {
    const res = await testApp.request().get('/admin/auth/google/start').expect(302);

    expect(res.headers['location']).toContain('https://accounts.google.test/authorize');
    expect(authorization.flows).toEqual([
      {
        redirectUri: `${adminUrl}/api/admin/auth/google/callback`,
        stateCookieName: 'nortly_admin_oauth',
      },
    ]);
    expect(parseSetCookie(res)['nortly_admin_oauth']).toMatchObject({
      value: fakeOAuthState,
      httpOnly: true,
      path: '/api/admin/auth/google',
    });
  });
});

describe('GET /admin/auth/google/callback', () => {
  it('denies an account without a staff member and creates no session', async () => {
    authorization.profile = { subject: 'google-x', email: 'ninguem@gmail.com', name: 'X' };

    const res = await callback().expect(302);

    expect(res.headers['location']).toBe(deniedUrl);
    expect(parseSetCookie(res)['nortly_admin_session']).toBeUndefined();
    expect(parseSetCookie(res)['nortly_admin_oauth']).toMatchObject({ value: '', maxAge: 0 });
    expect(await sessionCount()).toBe(0);
  });

  it('denies when Google reports an error', async () => {
    const member = await createStaffMember(testApp, 'founder');
    authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

    const res = await callback().query({ error: 'access_denied' }).expect(302);

    expect(res.headers['location']).toBe(deniedUrl);
    expect(await sessionCount()).toBe(0);
  });

  it('denies a callback without the state cookie', async () => {
    const member = await createStaffMember(testApp, 'founder');
    authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

    const res = await callback([]).expect(302);

    expect(res.headers['location']).toBe(deniedUrl);
    expect(await sessionCount()).toBe(0);
  });

  it('denies a revoked member', async () => {
    const member = await createStaffMember(testApp, 'reviewer');
    await revokeStaffMember(testApp, member.id);
    authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

    const res = await callback().expect(302);

    expect(res.headers['location']).toBe(deniedUrl);
    expect(await sessionCount()).toBe(0);
  });

  it('opens an mfa_pending session for an active member and binds the subject', async () => {
    const member = await createStaffMember(testApp, 'founder', { email: 'fundadora@nortly.dev' });
    authorization.profile = { subject: 'google-1', email: 'Fundadora@Nortly.dev', name: 'X' };

    const res = await callback().expect(302);

    expect(res.headers['location']).toBe(`${adminUrl}/entrar/segundo-fator`);
    const cookies = parseSetCookie(res);
    const session = cookies['nortly_admin_session'];
    expect(session).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/admin' });
    expect(cookies['nortly_admin_oauth']).toMatchObject({ value: '', maxAge: 0 });
    const rows = await database().transaction((tx) => tx.staffSession.findMany());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      memberId: member.id,
      stage: 'mfa_pending',
      tokenHash: hashToken(session?.value ?? ''),
    });
    const stored = await database().transaction((tx) =>
      tx.staffMember.findUniqueOrThrow({ where: { id: member.id } }),
    );
    expect(stored.googleSubject).toBe('google-1');
    const events = await database().transaction((tx) => tx.auditEvent.findMany());
    expect(events).toEqual([
      expect.objectContaining({
        action: 'staff.signed_in',
        actorId: member.id,
        actorRole: 'founder',
        targetType: 'staff_member',
        targetId: member.id,
      }),
    ]);
  });

  it('matches a bound member by subject and denies another subject for the same e-mail', async () => {
    const member = await createStaffMember(testApp, 'reviewer');
    authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };
    await callback().expect(302);

    authorization.profile = { subject: 'google-1', email: 'novo@gmail.com', name: 'X' };
    const bySubject = await callback().expect(302);
    expect(bySubject.headers['location']).toBe(`${adminUrl}/entrar/segundo-fator`);

    authorization.profile = { subject: 'google-2', email: member.email, name: 'X' };
    const otherSubject = await callback().expect(302);
    expect(otherSubject.headers['location']).toBe(deniedUrl);
    expect(await sessionCount()).toBe(2);
  });

  it('leaves the student session cookies untouched', async () => {
    const member = await createStaffMember(testApp, 'founder');
    authorization.profile = { subject: 'google-1', email: member.email, name: 'X' };

    const res = await callback([
      'nortly_access=student-access',
      'nortly_refresh=student-refresh',
      `nortly_admin_oauth=${fakeOAuthState}`,
    ]).expect(302);

    const cookies = parseSetCookie(res);
    expect(Object.keys(cookies).sort()).toEqual([
      'nortly_admin_invite',
      'nortly_admin_oauth',
      'nortly_admin_session',
    ]);
  });
});
