import { createTestApp, type TestApp } from '../../test/app';
import { founderAgent, reviewerAgent, staffAuditActions, type StaffAgent } from '../../test/staff';
import { hashToken } from '../common/ids';
import { DatabaseService } from '../database/database.service';
import { inviteViewSchema } from './dtos/admin-team.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

function invite(staff: StaffAgent, body: object, key = 'invite-key-001') {
  return staff.mutate('post', '/admin/team/invites').set('Idempotency-Key', key).send(body);
}

function act(staff: StaffAgent, inviteId: string, action: 'resend' | 'revoke', key: string) {
  return staff
    .mutate('post', `/admin/team/invites/${inviteId}/${action}`)
    .set('Idempotency-Key', key);
}

function database() {
  return testApp.app.get(DatabaseService);
}

const body = { email: 'Nova@Nortly.dev', role: 'reviewer' };

describe('POST /admin/team/invites', () => {
  it('refuses anonymous callers, reviewers and a founder without a recent MFA', async () => {
    await testApp.request().post('/admin/team/invites').send(body).expect(401);
    const reviewer = await reviewerAgent(testApp);
    await invite(reviewer, body).expect(403);
    const stale = await founderAgent(testApp, {
      mfaVerifiedAt: new Date(Date.now() - 11 * 60_000),
    });
    const res = await invite(stale, body).expect(403);
    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
  });

  it('creates the invite and the outbox row in the same transaction, storing only the hash', async () => {
    const founder = await founderAgent(testApp);
    const created = inviteViewSchema.parse((await invite(founder, body).expect(200)).body);
    expect(created).toMatchObject({
      email: 'nova@nortly.dev',
      role: 'reviewer',
      status: 'pending',
      delivery: 'pending',
    });
    const mails = await database().transaction((tx) => tx.mailOutbox.findMany());
    expect(mails).toHaveLength(1);
    const token = /token=([A-Za-z0-9_-]+)/.exec(mails[0]?.text ?? '')?.[1] ?? '';
    const stored = await database().transaction((tx) =>
      tx.staffInvite.findUniqueOrThrow({ where: { id: created.id } }),
    );
    expect(stored.tokenHash).toBe(hashToken(token));
    expect(stored.mailId).toBe(mails[0]?.id);
    expect(JSON.stringify(stored)).not.toContain(token);
    await expect(staffAuditActions(testApp, created.id)).resolves.toEqual(['team.invite_created']);
  });

  it('answers member_exists and invite_pending with 409', async () => {
    const founder = await founderAgent(testApp);
    await invite(founder, { email: founder.member.email, role: 'reviewer' })
      .expect(409)
      .expect((res) => {
        expect(res.body).toMatchObject({ code: 'member_exists' });
      });
    await invite(founder, body, 'invite-key-002').expect(200);
    await invite(founder, body, 'invite-key-003')
      .expect(409)
      .expect((res) => {
        expect(res.body).toMatchObject({ code: 'invite_pending' });
      });
  });

  it('validates the e-mail and the role', async () => {
    const founder = await founderAgent(testApp);
    await invite(founder, { email: 'not-an-email', role: 'reviewer' }).expect(422);
    await invite(founder, { email: 'a@nortly.dev', role: 'admin' }).expect(422);
  });

  it('replays the same idempotency key without a second mail', async () => {
    const founder = await founderAgent(testApp);
    await invite(founder, body).expect(200);
    await invite(founder, body).expect(200);
    await expect(database().transaction((tx) => tx.mailOutbox.count())).resolves.toBe(1);
  });
});

describe('resend and revoke', () => {
  it('resend replaces the previous token', async () => {
    const founder = await founderAgent(testApp);
    const created = inviteViewSchema.parse((await invite(founder, body).expect(200)).body);
    const before = await database().transaction((tx) =>
      tx.staffInvite.findUniqueOrThrow({ where: { id: created.id } }),
    );
    const resent = inviteViewSchema.parse(
      (await act(founder, created.id, 'resend', 'invite-key-002').expect(200)).body,
    );
    expect(resent).toMatchObject({ id: created.id, status: 'pending' });
    const after = await database().transaction((tx) =>
      tx.staffInvite.findUniqueOrThrow({ where: { id: created.id } }),
    );
    expect(after.tokenHash).not.toBe(before.tokenHash);
    expect(after.mailId).not.toBe(before.mailId);
    await expect(database().transaction((tx) => tx.mailOutbox.count())).resolves.toBe(2);
  });

  it('revokes, then refuses to resend or revoke again with 409', async () => {
    const founder = await founderAgent(testApp);
    const created = inviteViewSchema.parse((await invite(founder, body).expect(200)).body);
    const revoked = inviteViewSchema.parse(
      (await act(founder, created.id, 'revoke', 'invite-key-002').expect(200)).body,
    );
    expect(revoked.status).toBe('revoked');
    await act(founder, created.id, 'resend', 'invite-key-003').expect(409);
    await act(founder, created.id, 'revoke', 'invite-key-004').expect(409);
    await act(founder, 'missing', 'revoke', 'invite-key-005').expect(404);
  });

  it('refuses reviewers', async () => {
    const reviewer = await reviewerAgent(testApp);
    await act(reviewer, 'any', 'resend', 'invite-key-001').expect(403);
    await act(reviewer, 'any', 'revoke', 'invite-key-002').expect(403);
  });

  it('starts a new delivery as pending after resending a failed one', async () => {
    const founder = await founderAgent(testApp);
    const created = inviteViewSchema.parse((await invite(founder, body).expect(200)).body);
    await database().transaction((tx) =>
      tx.mailOutbox.updateMany({ data: { status: 'failed', lastError: 'no_mail_provider' } }),
    );
    const resent = inviteViewSchema.parse(
      (await act(founder, created.id, 'resend', 'invite-key-002').expect(200)).body,
    );
    expect(resent.delivery).toBe('pending');
  });
});
