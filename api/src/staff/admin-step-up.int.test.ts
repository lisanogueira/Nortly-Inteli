import { Controller, Module, Post } from '@nestjs/common';
import { createTestApp, type TestApp } from '../../test/app';
import {
  createStaffMember,
  enrollStaffTotp,
  minutesBefore,
  setStaffSessionDates,
  staffAgentFor,
  staffAuditActions,
  staffSessionRow,
  totpFor,
} from '../../test/staff';
import { Staff } from '../common/staff.decorator';
import { adminSessionResponseSchema } from './dtos/mfa.dto';

@Controller('admin/probe')
class ProbeController {
  @Post('critical')
  @Staff('account.destroy', { recentMfa: true })
  critical(): { ok: boolean } {
    return { ok: true };
  }
}

@Module({ controllers: [ProbeController] })
class ProbeModule {}

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp({ imports: [ProbeModule] });
});

afterEach(async () => {
  await testApp.close();
});

async function staleFounder() {
  const member = await createStaffMember(testApp, 'founder');
  const secret = await enrollStaffTotp(testApp, member.id);
  const staff = await staffAgentFor(testApp, member);
  await setStaffSessionDates(testApp, staff.sessionId, { mfaVerifiedAt: minutesBefore(11) });
  return { member, secret, staff };
}

describe('POST /admin/auth/step-up', () => {
  it('unlocks a recentMfa route that was refused after 10 minutes', async () => {
    const { member, secret, staff } = await staleFounder();
    const refused = await staff.mutate('post', '/admin/probe/critical').expect(403);
    expect(refused.body).toMatchObject({ code: 'recent_mfa_required' });

    const res = await staff
      .mutate('post', '/admin/auth/step-up')
      .send({ code: totpFor(secret) })
      .expect(200);

    const { session } = adminSessionResponseSchema.parse(res.body);
    expect(session.stage).toBe('active');
    expect(session.csrfToken).toBe(staff.csrfToken);
    expect(new Date(session.recentMfaUntil ?? 0).getTime()).toBeGreaterThan(Date.now());
    await staff.mutate('post', '/admin/probe/critical').expect(201);
    expect(await staffAuditActions(testApp, member.id)).toContain('staff.mfa_stepped_up');
  });

  it('rejects a wrong code with 422 and keeps the route locked', async () => {
    const { staff } = await staleFounder();

    const res = await staff
      .mutate('post', '/admin/auth/step-up')
      .send({ code: '000000' })
      .expect(422);

    expect(res.body).toMatchObject({ code: 'mfa_invalid_code' });
    expect((await staffSessionRow(testApp, staff.sessionId)).mfaFailures).toBe(1);
    await staff.mutate('post', '/admin/probe/critical').expect(403);
  });

  it('revokes the session on the fifth failure', async () => {
    const { staff } = await staleFounder();
    const attempt = () => staff.mutate('post', '/admin/auth/step-up').send({ code: '000000' });

    for (let i = 0; i < 4; i += 1) await attempt().expect(422);
    const res = await attempt().expect(401);

    expect(res.body).toMatchObject({ code: 'admin_session_expired' });
    await staff.agent.get('/admin/auth/session').expect(401);
  });

  it('refuses a pending session', async () => {
    const member = await createStaffMember(testApp, 'founder');
    const secret = await enrollStaffTotp(testApp, member.id);
    const staff = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });

    const res = await staff
      .mutate('post', '/admin/auth/step-up')
      .send({ code: totpFor(secret) })
      .expect(403);

    expect(res.body).toMatchObject({ code: 'mfa_required' });
  });
});
