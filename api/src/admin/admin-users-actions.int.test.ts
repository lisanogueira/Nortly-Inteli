import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { founderAgent, reviewerAgent, staffAuditActions, type StaffAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { adminUserDetailSchema } from './dtos/admin-user.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const reason = 'Reincidência em conteúdo ofensivo';

function act(
  staff: StaffAgent,
  userId: string,
  action: string,
  body: object,
  key = 'user-key-0001',
) {
  return staff
    .mutate('post', `/admin/users/${userId}/${action}`)
    .set('Idempotency-Key', key)
    .send(body);
}

describe('POST /admin/users/:userId/suspension and /reactivation', () => {
  it('refuses anonymous callers, students and reviewers', async () => {
    const student = await onboardedAgent(testApp);
    await testApp.request().post(`/admin/users/${student.user.id}/suspension`).send({}).expect(401);
    const reviewer = await reviewerAgent(testApp);
    await act(reviewer, student.user.id, 'suspension', { days: 3, reason, version: 1 }).expect(403);
    await act(reviewer, student.user.id, 'reactivation', { reason, version: 1 }).expect(403);
  });

  it('suspends for the requested days and the student gets 403 on the next call', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    await ana.agent.get('/auth/me').expect(200);
    const res = await act(founder, ana.user.id, 'suspension', {
      days: 10,
      reason,
      version: 1,
    }).expect(200);
    const detail = adminUserDetailSchema.parse(res.body);
    expect(detail).toMatchObject({ status: 'suspended', version: 2 });
    expect(detail.sanctions).toHaveLength(1);
    await ana.agent.get('/auth/me').expect(403);
    await expect(staffAuditActions(testApp, ana.user.id)).resolves.toEqual(['account.suspended']);
  });

  it('validates the number of days and the reason', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp);
    await act(founder, ana.user.id, 'suspension', { days: 0, reason, version: 1 }).expect(422);
    await act(founder, ana.user.id, 'suspension', { days: 31, reason, version: 1 }).expect(422);
    await act(founder, ana.user.id, 'suspension', { days: 3, reason: 'curto', version: 1 }).expect(
      422,
    );
  });

  it('rejects a stale version and answers 404 for an unknown account', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp);
    const res = await act(founder, ana.user.id, 'suspension', {
      days: 3,
      reason,
      version: 7,
    }).expect(409);
    expect(res.body).toMatchObject({ code: 'stale_version', details: { currentVersion: 1 } });
    await act(founder, 'unknown', 'suspension', { days: 3, reason, version: 1 }).expect(404);
  });

  it('reactivates a suspended account so the student can sign in again', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    await act(founder, ana.user.id, 'suspension', { days: 5, reason, version: 1 }).expect(200);
    const res = await act(
      founder,
      ana.user.id,
      'reactivation',
      { reason, version: 2 },
      'user-key-0002',
    ).expect(200);
    expect(adminUserDetailSchema.parse(res.body)).toMatchObject({ status: 'open', version: 3 });
    await testApp
      .request()
      .post('/auth/login')
      .send({ email: 'ana@nortly.dev', password: 'nortly123' })
      .expect(200);
  });

  it('answers 409 not_suspended when reactivating a banned or open account', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp);
    const open = await act(founder, ana.user.id, 'reactivation', { reason, version: 1 }).expect(
      409,
    );
    expect(open.body).toMatchObject({ code: 'not_suspended' });
  });
});

describe('POST /admin/users/:userId/ban', () => {
  it('requires a founder with a recent MFA', async () => {
    const ana = await onboardedAgent(testApp);
    const body = { reason, confirmation: 'BANIR', version: 1 };
    await testApp.request().post(`/admin/users/${ana.user.id}/ban`).send(body).expect(401);
    const reviewer = await reviewerAgent(testApp);
    await act(reviewer, ana.user.id, 'ban', body).expect(403);
    const stale = await founderAgent(testApp, {
      mfaVerifiedAt: new Date(Date.now() - 11 * 60_000),
    });
    const res = await act(stale, ana.user.id, 'ban', body).expect(403);
    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
  });

  it('bans the account, answers the detail and the student is refused', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    const res = await act(founder, ana.user.id, 'ban', {
      reason,
      confirmation: 'BANIR',
      version: 1,
    }).expect(200);
    expect(adminUserDetailSchema.parse(res.body)).toMatchObject({ status: 'banned', version: 2 });
    const refused = await ana.agent.get('/auth/me').expect(403);
    expect(refused.body).toMatchObject({ code: 'account_banned' });
    await expect(staffAuditActions(testApp, ana.user.id)).resolves.toEqual(['account.banned']);
  });

  it('requires the BANIR confirmation and the current version', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp);
    await act(founder, ana.user.id, 'ban', { reason, confirmation: 'banir', version: 1 }).expect(
      422,
    );
    await act(founder, ana.user.id, 'ban', { reason, confirmation: 'BANIR', version: 9 }).expect(
      409,
    );
  });

  it('is never undone by the generic reactivation and has no undo route', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp);
    await act(founder, ana.user.id, 'ban', { reason, confirmation: 'BANIR', version: 1 }).expect(
      200,
    );
    const res = await act(
      founder,
      ana.user.id,
      'reactivation',
      { reason, version: 2 },
      'user-key-0002',
    ).expect(409);
    expect(res.body).toMatchObject({ code: 'not_suspended' });
    await act(founder, ana.user.id, 'ban/undo', { reason, version: 2 }, 'user-key-0003').expect(
      404,
    );
  });
});

describe('POST /admin/users/:userId/deletion', () => {
  it('requires a founder with a recent MFA', async () => {
    const ana = await onboardedAgent(testApp);
    const body = { reason, confirmation: 'EXCLUIR', version: 1 };
    await testApp.request().post(`/admin/users/${ana.user.id}/deletion`).send(body).expect(401);
    const reviewer = await reviewerAgent(testApp);
    await act(reviewer, ana.user.id, 'deletion', body).expect(403);
    const stale = await founderAgent(testApp, {
      mfaVerifiedAt: new Date(Date.now() - 11 * 60_000),
    });
    const res = await act(stale, ana.user.id, 'deletion', body).expect(403);
    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
  });

  it('closes the account with a purge date, revokes the sessions and records the event', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    const res = await act(founder, ana.user.id, 'deletion', {
      reason,
      confirmation: 'EXCLUIR',
      version: 1,
    }).expect(200);
    const detail = adminUserDetailSchema.parse(res.body);
    expect(detail.status).toBe('closed');
    expect(detail.purgeAt).not.toBeNull();
    await ana.agent.get('/auth/me').expect(401);
    await ana.agent.post('/auth/refresh').expect(401);
    await expect(staffAuditActions(testApp, ana.user.id)).resolves.toEqual(['account.deleted']);
  });

  it('requires the EXCLUIR confirmation, the current version and an open account', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp);
    await act(founder, ana.user.id, 'deletion', {
      reason,
      confirmation: 'BANIR',
      version: 1,
    }).expect(422);
    await act(founder, ana.user.id, 'deletion', {
      reason,
      confirmation: 'EXCLUIR',
      version: 9,
    }).expect(409);
    await act(founder, ana.user.id, 'deletion', {
      reason,
      confirmation: 'EXCLUIR',
      version: 1,
    }).expect(200);
    const again = await act(
      founder,
      ana.user.id,
      'deletion',
      { reason, confirmation: 'EXCLUIR', version: 2 },
      'user-key-0002',
    ).expect(409);
    expect(again.body).toMatchObject({ code: 'account_closed' });
  });
});
