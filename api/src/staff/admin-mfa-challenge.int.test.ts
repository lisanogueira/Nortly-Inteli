import { createTestApp, type TestApp } from '../../test/app';
import { parseSetCookie } from '../../test/cookies';
import {
  createStaffMember,
  enrollStaffTotp,
  staffAgentFor,
  staffAuditActions,
  staffSessionRow,
  totpFor,
} from '../../test/staff';
import { hashToken } from '../common/ids';
import { adminSessionCookieName } from './cookies';
import { adminSessionResponseSchema } from './dtos/mfa.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

async function challengedFounder() {
  const member = await createStaffMember(testApp, 'founder');
  const secret = await enrollStaffTotp(testApp, member.id);
  const staff = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });
  return { member, secret, staff };
}

describe('POST /admin/auth/mfa/challenge', () => {
  it('activates the session, rotates the cookie and records the event', async () => {
    const { member, secret, staff } = await challengedFounder();

    const res = await staff
      .mutate('post', '/admin/auth/mfa/challenge')
      .send({ code: totpFor(secret) })
      .expect(200);

    const { session } = adminSessionResponseSchema.parse(res.body);
    expect(session).toMatchObject({ stage: 'active', member: { role: 'founder' } });
    const cookie = parseSetCookie(res)[adminSessionCookieName]?.value ?? '';
    expect(cookie).not.toBe(staff.token);
    const row = await staffSessionRow(testApp, staff.sessionId);
    expect(row).toMatchObject({ stage: 'active', mfaFailures: 0, tokenHash: hashToken(cookie) });
    expect(row.mfaVerifiedAt).not.toBeNull();
    expect(await staffAuditActions(testApp, member.id)).toContain('staff.mfa_verified');
    await testApp.request().get('/admin/auth/session').set('Cookie', staff.cookie).expect(401);
  });

  it('refuses the same code a second time', async () => {
    const { member, secret, staff } = await challengedFounder();
    const code = totpFor(secret);
    await staff.mutate('post', '/admin/auth/mfa/challenge').send({ code }).expect(200);
    const other = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });

    const res = await other.mutate('post', '/admin/auth/mfa/challenge').send({ code }).expect(422);

    expect(res.body).toMatchObject({ code: 'mfa_invalid_code' });
  });

  it('accepts a code only once across parallel requests', async () => {
    const { member, secret, staff } = await challengedFounder();
    const other = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });
    const code = totpFor(secret);

    const responses = await Promise.all(
      [staff, other].map((agent) =>
        agent.mutate('post', '/admin/auth/mfa/challenge').send({ code }),
      ),
    );

    expect(responses.map((res) => res.status).sort()).toEqual([200, 422]);
  });

  it('revokes the session and responds 401 on the fifth failure', async () => {
    const { staff } = await challengedFounder();
    const attempt = () =>
      staff.mutate('post', '/admin/auth/mfa/challenge').send({ code: '000000' });

    for (let i = 0; i < 4; i += 1) {
      const res = await attempt().expect(422);
      expect(res.body).toMatchObject({ code: 'mfa_invalid_code' });
    }
    const res = await attempt().expect(401);

    expect(res.body).toMatchObject({ code: 'admin_session_expired' });
    expect((await staffSessionRow(testApp, staff.sessionId)).revokedAt).not.toBeNull();
    await staff.agent.get('/admin/auth/session').expect(401);
  });

  it('refuses a member without a confirmed factor', async () => {
    const member = await createStaffMember(testApp, 'reviewer');
    const staff = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });

    const res = await staff
      .mutate('post', '/admin/auth/mfa/challenge')
      .send({ code: '123456' })
      .expect(409);

    expect(res.body).toMatchObject({ code: 'mfa_not_enrolled' });
  });
});
