import { createTestApp, type TestApp } from '../../test/app';
import { parseSetCookie } from '../../test/cookies';
import {
  enrollStaffMfa,
  founderAgent,
  minutesBefore,
  reviewerAgent,
  setStaffSessionDates,
  staffSessionRow,
} from '../../test/staff';
import { adminSessionSchema } from './dtos/admin-session.dto';
import { csrfTokenFor } from './staff-sessions';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

describe('GET /admin/auth/session', () => {
  it('responds 401 without a session', async () => {
    const res = await testApp.request().get('/admin/auth/session').expect(401);
    expect(res.body).toMatchObject({ code: 'admin_session_expired' });
  });

  it('describes an active session with its role, capabilities and CSRF token', async () => {
    const founder = await founderAgent(testApp, { name: 'Fundadora', email: 'f@nortly.dev' });

    const res = await founder.agent.get('/admin/auth/session').expect(200);

    const session = adminSessionSchema.parse(res.body);
    expect(session).toMatchObject({
      stage: 'active',
      member: { id: founder.member.id, name: 'Fundadora', email: 'f@nortly.dev', role: 'founder' },
      csrfToken: csrfTokenFor(founder.token),
    });
    expect(session.csrfToken).toBe(founder.csrfToken);
    expect(session.capabilities).toContain('team.manage');
    expect(session.recentMfaUntil).not.toBeNull();
  });

  it('asks for enrollment while pending without a confirmed factor and hides the role', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });

    const res = await reviewer.agent.get('/admin/auth/session').expect(200);

    expect(res.body).toMatchObject({
      stage: 'mfa_enrollment',
      member: { id: reviewer.member.id, role: null },
      capabilities: [],
      recentMfaUntil: null,
    });
  });

  it('challenges a pending member with a confirmed factor', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });
    await enrollStaffMfa(testApp, reviewer.member.id);

    const res = await reviewer.agent.get('/admin/auth/session').expect(200);

    expect(res.body).toMatchObject({ stage: 'mfa_challenge', capabilities: [] });
  });

  it('does not advance lastActivityAt without x-admin-activity', async () => {
    const founder = await founderAgent(testApp);
    const lastActivityAt = minutesBefore(5);
    await setStaffSessionDates(testApp, founder.sessionId, { lastActivityAt });

    const res = await founder.agent.get('/admin/auth/session').expect(200);

    expect((await staffSessionRow(testApp, founder.sessionId)).lastActivityAt).toEqual(
      lastActivityAt,
    );
    expect(adminSessionSchema.parse(res.body).idleExpiresAt).toBe(
      new Date(lastActivityAt.getTime() + 30 * 60_000).toISOString(),
    );
  });

  it('advances lastActivityAt with x-admin-activity', async () => {
    const founder = await founderAgent(testApp);
    const lastActivityAt = minutesBefore(5);
    await setStaffSessionDates(testApp, founder.sessionId, { lastActivityAt });

    await founder.agent.get('/admin/auth/session').set('x-admin-activity', '1').expect(200);

    const row = await staffSessionRow(testApp, founder.sessionId);
    expect(row.lastActivityAt.getTime()).toBeGreaterThan(lastActivityAt.getTime());
  });
});

describe('POST /admin/auth/logout', () => {
  it('revokes the session and clears the cookie', async () => {
    const founder = await founderAgent(testApp);

    const res = await founder.agent
      .post('/admin/auth/logout')
      .set('Origin', founder.origin)
      .expect(200);

    expect(res.body).toEqual({ ok: true });
    expect(parseSetCookie(res)['nortly_admin_session']).toMatchObject({
      value: '',
      maxAge: 0,
      path: '/admin',
    });
    expect((await staffSessionRow(testApp, founder.sessionId)).revokedAt).not.toBeNull();
    await founder.agent.get('/admin/auth/session').expect(401);
  });

  it('revokes an expired session and clears the cookie without an origin', async () => {
    const founder = await founderAgent(testApp);
    await setStaffSessionDates(testApp, founder.sessionId, { lastActivityAt: minutesBefore(45) });

    const res = await founder.agent.post('/admin/auth/logout').expect(200);

    expect(parseSetCookie(res)['nortly_admin_session']).toMatchObject({ maxAge: 0 });
    expect((await staffSessionRow(testApp, founder.sessionId)).revokedAt).not.toBeNull();
  });

  it('answers ok and clears the cookie without any session', async () => {
    const res = await testApp.request().post('/admin/auth/logout').expect(200);

    expect(res.body).toEqual({ ok: true });
    expect(parseSetCookie(res)['nortly_admin_session']).toMatchObject({ maxAge: 0 });
  });

  it('refuses a cross-site logout of a live session', async () => {
    const founder = await founderAgent(testApp);

    const res = await founder.agent
      .post('/admin/auth/logout')
      .set('Origin', 'https://evil.example')
      .expect(403);

    expect(res.body).toMatchObject({ code: 'origin_not_allowed' });
    expect(parseSetCookie(res)['nortly_admin_session']).toBeUndefined();
    expect((await staffSessionRow(testApp, founder.sessionId)).revokedAt).toBeNull();
  });
});
