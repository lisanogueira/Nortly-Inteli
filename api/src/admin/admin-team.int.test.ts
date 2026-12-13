import { createTestApp, type TestApp } from '../../test/app';
import {
  enrollStaffMfa,
  founderAgent,
  reviewerAgent,
  staffAuditActions,
  type StaffAgent,
} from '../../test/staff';
import { DatabaseService } from '../database/database.service';
import { memberViewSchema, teamSchema } from './dtos/admin-team.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

const reason = 'Saiu da equipe do Nortly';

function putRole(staff: StaffAgent, memberId: string, body: object, key = 'role-key-0001') {
  return staff
    .mutate('put', `/admin/team/members/${memberId}/role`)
    .set('Idempotency-Key', key)
    .send(body);
}

function postMember(
  staff: StaffAgent,
  memberId: string,
  action: 'revoke' | 'mfa-reset',
  body: object,
  key = 'member-key-001',
) {
  return staff
    .mutate('post', `/admin/team/members/${memberId}/${action}`)
    .set('Idempotency-Key', key)
    .send(body);
}

describe('PUT /admin/team/members/:memberId/role', () => {
  it('refuses anonymous callers, reviewers and a founder without a recent MFA', async () => {
    await testApp.request().put('/admin/team/members/x/role').send({}).expect(401);
    const reviewer = await reviewerAgent(testApp);
    await putRole(reviewer, 'x', { role: 'founder', version: 1 }).expect(403);
    const stale = await founderAgent(testApp, {
      mfaVerifiedAt: new Date(Date.now() - 11 * 60_000),
    });
    const res = await putRole(stale, 'x', { role: 'founder', version: 1 }).expect(403);
    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
  });

  it('promotes a reviewer, who gets the new capabilities on the next call', async () => {
    const founder = await founderAgent(testApp);
    const target = await reviewerAgent(testApp);
    await target.agent.get('/admin/audit').expect(403);
    const res = await putRole(founder, target.member.id, { role: 'founder', version: 1 }).expect(
      200,
    );
    expect(memberViewSchema.parse(res.body)).toMatchObject({ role: 'founder', version: 2 });
    await target.agent.get('/admin/audit').expect(200);
    await expect(staffAuditActions(testApp, target.member.id)).resolves.toEqual([
      'team.member_role_changed',
    ]);
  });

  it('refuses changing your own role with 422 self_change', async () => {
    const founder = await founderAgent(testApp);
    const res = await putRole(founder, founder.member.id, { role: 'reviewer', version: 1 }).expect(
      422,
    );
    expect(res.body).toMatchObject({ code: 'self_change' });
  });

  it('answers stale_version and 404', async () => {
    const founder = await founderAgent(testApp);
    const target = await reviewerAgent(testApp);
    const stale = await putRole(founder, target.member.id, { role: 'founder', version: 7 }).expect(
      409,
    );
    expect(stale.body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 1, status: 'active' },
    });
    await putRole(founder, 'missing', { role: 'founder', version: 1 }, 'role-key-0002').expect(404);
  });
});

describe('POST /admin/team/members/:memberId/revoke', () => {
  it('refuses reviewers and a founder without a recent MFA', async () => {
    const reviewer = await reviewerAgent(testApp);
    await postMember(reviewer, 'x', 'revoke', { reason, version: 1 }).expect(403);
    const stale = await founderAgent(testApp, {
      mfaVerifiedAt: new Date(Date.now() - 11 * 60_000),
    });
    const res = await postMember(stale, 'x', 'revoke', { reason, version: 1 }).expect(403);
    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
  });

  it('revokes the member and the next call of the revoked member gets 401', async () => {
    const founder = await founderAgent(testApp);
    const target = await reviewerAgent(testApp);
    await target.agent.get('/admin/mentorships').expect(200);
    const res = await postMember(founder, target.member.id, 'revoke', {
      reason,
      version: 1,
    }).expect(200);
    expect(memberViewSchema.parse(res.body)).toMatchObject({ status: 'revoked', version: 2 });
    const next = await target.agent.get('/admin/mentorships').expect(401);
    expect(next.body).toMatchObject({ code: 'admin_session_expired' });
    await expect(staffAuditActions(testApp, target.member.id)).resolves.toEqual([
      'team.member_revoked',
    ]);
  });

  it('refuses revoking yourself with 422 self_change and validates the reason', async () => {
    const founder = await founderAgent(testApp);
    const own = await postMember(founder, founder.member.id, 'revoke', {
      reason,
      version: 1,
    }).expect(422);
    expect(own.body).toMatchObject({ code: 'self_change' });
    const target = await reviewerAgent(testApp);
    await postMember(
      founder,
      target.member.id,
      'revoke',
      { reason: 'curto', version: 1 },
      'member-key-002',
    ).expect(422);
  });

  it('lets only one of two founders remove the other at the same time', async () => {
    const first = await founderAgent(testApp);
    const second = await founderAgent(testApp);
    const results = await Promise.all([
      postMember(first, second.member.id, 'revoke', { reason, version: 1 }, 'member-key-003'),
      postMember(second, first.member.id, 'revoke', { reason, version: 1 }, 'member-key-004'),
    ]);
    const statuses = results.map((res) => res.status).sort();
    expect(statuses[0]).toBe(200);
    expect([401, 409]).toContain(statuses[1]);
    const active = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.staffMember.count({ where: { role: 'founder', status: 'active' } }));
    expect(active).toBe(1);
  });
});

describe('POST /admin/team/members/:memberId/mfa-reset', () => {
  it('refuses reviewers and a founder without a recent MFA', async () => {
    const reviewer = await reviewerAgent(testApp);
    await postMember(reviewer, 'x', 'mfa-reset', { reason, version: 1 }).expect(403);
    const stale = await founderAgent(testApp, {
      mfaVerifiedAt: new Date(Date.now() - 11 * 60_000),
    });
    const res = await postMember(stale, 'x', 'mfa-reset', { reason, version: 1 }).expect(403);
    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
  });

  it('erases the factor and the sessions so the next sign in needs a new enrollment', async () => {
    const founder = await founderAgent(testApp);
    const target = await reviewerAgent(testApp);
    await enrollStaffMfa(testApp, target.member.id);
    const res = await postMember(founder, target.member.id, 'mfa-reset', {
      reason,
      version: 1,
    }).expect(200);
    expect(memberViewSchema.parse(res.body)).toMatchObject({ mfaEnrolled: false, version: 2 });
    await target.agent.get('/admin/mentorships').expect(401);
    const factor = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.staffMfa.findUnique({ where: { memberId: target.member.id } }));
    expect(factor?.enrolledAt ?? null).toBeNull();
    await expect(staffAuditActions(testApp, target.member.id)).resolves.toEqual([
      'team.member_mfa_reset',
    ]);
  });

  it('refuses resetting yourself with 422 self_reset', async () => {
    const founder = await founderAgent(testApp);
    const res = await postMember(founder, founder.member.id, 'mfa-reset', {
      reason,
      version: 1,
    }).expect(422);
    expect(res.body).toMatchObject({ code: 'self_reset' });
  });

  it('answers stale_version, 404 and validates the reason', async () => {
    const founder = await founderAgent(testApp);
    const target = await reviewerAgent(testApp);
    await postMember(
      founder,
      target.member.id,
      'mfa-reset',
      { reason, version: 5 },
      'member-key-002',
    ).expect(409);
    await postMember(
      founder,
      'missing',
      'mfa-reset',
      { reason, version: 1 },
      'member-key-003',
    ).expect(404);
    await postMember(
      founder,
      target.member.id,
      'mfa-reset',
      { reason: 'curto', version: 1 },
      'member-key-004',
    ).expect(422);
  });
});

describe('GET /admin/team', () => {
  it('refuses anonymous callers and reviewers', async () => {
    await testApp.request().get('/admin/team').expect(401);
    const reviewer = await reviewerAgent(testApp);
    await reviewer.agent.get('/admin/team').expect(403);
  });

  it('lists members and invites with the delivery and the expiry by the server clock', async () => {
    const founder = await founderAgent(testApp);
    const reviewer = await reviewerAgent(testApp);
    await enrollStaffMfa(testApp, reviewer.member.id);
    await founder
      .mutate('post', '/admin/team/invites')
      .set('Idempotency-Key', 'team-key-0001')
      .send({ email: 'nova@nortly.dev', role: 'reviewer' })
      .expect(200);
    await founder
      .mutate('post', '/admin/team/invites')
      .set('Idempotency-Key', 'team-key-0002')
      .send({ email: 'velha@nortly.dev', role: 'founder' })
      .expect(200);
    await testApp.app.get(DatabaseService).transaction((tx) =>
      tx.staffInvite.updateMany({
        where: { email: 'velha@nortly.dev' },
        data: { expiresAt: new Date(Date.now() - 1000) },
      }),
    );
    const team = teamSchema.parse((await founder.agent.get('/admin/team').expect(200)).body);
    expect(team.members.map((member) => member.id)).toEqual(
      expect.arrayContaining([founder.member.id, reviewer.member.id]),
    );
    expect(team.members.find((member) => member.id === reviewer.member.id)).toMatchObject({
      mfaEnrolled: true,
      role: 'reviewer',
      version: 1,
    });
    const byEmail = new Map(team.invites.map((invite) => [invite.email, invite]));
    expect(byEmail.get('nova@nortly.dev')).toMatchObject({
      status: 'pending',
      delivery: 'pending',
    });
    expect(byEmail.get('velha@nortly.dev')).toMatchObject({ status: 'expired' });
  });

  it('shows the failed delivery taken from the outbox', async () => {
    const founder = await founderAgent(testApp);
    await founder
      .mutate('post', '/admin/team/invites')
      .set('Idempotency-Key', 'team-key-0003')
      .send({ email: 'nova@nortly.dev', role: 'reviewer' })
      .expect(200);
    await testApp.app
      .get(DatabaseService)
      .transaction((tx) =>
        tx.mailOutbox.updateMany({ data: { status: 'failed', lastError: 'no_mail_provider' } }),
      );
    const team = teamSchema.parse((await founder.agent.get('/admin/team').expect(200)).body);
    expect(team.invites[0]?.delivery).toBe('failed');
  });
});
