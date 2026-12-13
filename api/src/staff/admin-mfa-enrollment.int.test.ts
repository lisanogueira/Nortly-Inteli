import { createTestApp, type TestApp } from '../../test/app';
import { parseSetCookie } from '../../test/cookies';
import {
  enrollStaffTotp,
  founderAgent,
  reviewerAgent,
  staffAuditActions,
  staffSessionRow,
  totpFor,
  type StaffAgent,
} from '../../test/staff';
import { hashToken } from '../common/ids';
import { DatabaseService } from '../database/database.service';
import { adminSessionCookieName } from './cookies';
import { recoveryCodeHash } from './domain/recovery-codes';
import { mfaEnrollmentConfirmationSchema, mfaEnrollmentResponseSchema } from './dtos/mfa.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

async function startEnrollment(staff: StaffAgent): Promise<string> {
  const res = await staff.mutate('post', '/admin/auth/mfa/enrollment').expect(200);
  const uri = new URL(mfaEnrollmentResponseSchema.parse(res.body).otpauthUri);
  expect(uri.protocol).toBe('otpauth:');
  return uri.searchParams.get('secret') ?? '';
}

function recoveryRows(memberId: string) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.staffRecoveryCode.findMany({ where: { memberId } }));
}

describe('POST /admin/auth/mfa/enrollment', () => {
  it('returns an otpauth URI and keeps the secret only encrypted and pending', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });

    const secret = await startEnrollment(reviewer);

    const row = await testApp.app
      .get(DatabaseService)
      .transaction((tx) =>
        tx.staffMfa.findUniqueOrThrow({ where: { memberId: reviewer.member.id } }),
      );
    expect(row).toMatchObject({ secret: null, enrolledAt: null });
    expect(row.pendingSecret).not.toContain(secret);
  });

  it('refuses a member who already has a factor', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });
    await enrollStaffTotp(testApp, reviewer.member.id);

    const res = await reviewer.mutate('post', '/admin/auth/mfa/enrollment').expect(409);

    expect(res.body).toMatchObject({ code: 'mfa_already_enrolled' });
  });

  it('refuses an active session and a missing CSRF token', async () => {
    const founder = await founderAgent(testApp);
    const pending = await reviewerAgent(testApp, { stage: 'mfa_pending' });

    const active = await founder.mutate('post', '/admin/auth/mfa/enrollment').expect(403);
    const noCsrf = await pending.agent
      .post('/admin/auth/mfa/enrollment')
      .set('Origin', pending.origin)
      .expect(403);

    expect(active.body).toMatchObject({ code: 'forbidden' });
    expect(noCsrf.body).toMatchObject({ code: 'csrf_invalid' });
  });
});

describe('POST /admin/auth/mfa/enrollment/confirm', () => {
  it('activates the factor, returns recovery codes once and rotates the session', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });
    const secret = await startEnrollment(reviewer);

    const res = await reviewer
      .mutate('post', '/admin/auth/mfa/enrollment/confirm')
      .send({ code: totpFor(secret) })
      .expect(200);

    const { session, recoveryCodes: codes } = mfaEnrollmentConfirmationSchema.parse(res.body);
    expect(session).toMatchObject({ stage: 'active', member: { role: 'reviewer' } });
    expect(session.recentMfaUntil).not.toBeNull();
    const rows = await recoveryRows(reviewer.member.id);
    expect(rows.map((row) => row.codeHash).sort()).toEqual(codes.map(recoveryCodeHash).sort());
    expect(JSON.stringify(rows)).not.toContain(codes[0]);

    const cookie = parseSetCookie(res)[adminSessionCookieName];
    expect(cookie?.value).toBeTruthy();
    expect(cookie?.value).not.toBe(reviewer.token);
    const row = await staffSessionRow(testApp, reviewer.sessionId);
    expect(row).toMatchObject({ stage: 'active', mfaFailures: 0 });
    expect(row.tokenHash).toBe(hashToken(cookie?.value ?? ''));
    expect(row.mfaVerifiedAt).not.toBeNull();
    expect(await staffAuditActions(testApp, reviewer.member.id)).toContain('staff.mfa_enrolled');

    await testApp.request().get('/admin/auth/session').set('Cookie', reviewer.cookie).expect(401);
    await testApp
      .request()
      .get('/admin/auth/session')
      .set('Cookie', `${adminSessionCookieName}=${cookie?.value ?? ''}`)
      .expect(200);
  });

  it('rejects a wrong code with 422 and counts the failure', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });
    await startEnrollment(reviewer);

    const res = await reviewer
      .mutate('post', '/admin/auth/mfa/enrollment/confirm')
      .send({ code: '000000' })
      .expect(422);

    expect(res.body).toMatchObject({ code: 'mfa_invalid_code' });
    expect(await staffSessionRow(testApp, reviewer.sessionId)).toMatchObject({
      mfaFailures: 1,
      stage: 'mfa_pending',
    });
    expect(await recoveryRows(reviewer.member.id)).toHaveLength(0);
  });

  it('revokes the session on the fifth failure', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });
    await startEnrollment(reviewer);
    const attempt = () =>
      reviewer.mutate('post', '/admin/auth/mfa/enrollment/confirm').send({ code: '000000' });

    for (let i = 0; i < 4; i += 1) await attempt().expect(422);
    const res = await attempt().expect(401);

    expect(res.body).toMatchObject({ code: 'admin_session_expired' });
    expect((await staffSessionRow(testApp, reviewer.sessionId)).revokedAt).not.toBeNull();
  });

  it('validates the body', async () => {
    const reviewer = await reviewerAgent(testApp, { stage: 'mfa_pending' });

    const res = await reviewer
      .mutate('post', '/admin/auth/mfa/enrollment/confirm')
      .send({})
      .expect(422);

    expect(res.body).toMatchObject({ code: 'invalid_body' });
  });
});
