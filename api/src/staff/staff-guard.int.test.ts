import { Controller, Get, Inject, Module, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { createTestApp, type TestApp } from '../../test/app';
import { createUser, signIn } from '../../test/session';
import {
  founderAgent,
  minutesBefore,
  reviewerAgent,
  revokeStaffMember,
  setStaffSessionDates,
  staffSessionRow,
} from '../../test/staff';
import { getStaffPrincipal, type StaffPrincipal } from '../common/staff-principal';
import { Staff } from '../common/staff.decorator';

@Controller('admin/probe')
class ProbeController {
  constructor(@Inject(ClsService) private readonly cls: ClsService) {}

  @Get('overview')
  @Staff('overview.read')
  overview(): StaffPrincipal {
    return getStaffPrincipal(this.cls);
  }

  @Post('decisions')
  @Staff('mentorship.decide')
  decide(): { ok: boolean } {
    return { ok: true };
  }

  @Post('catalog')
  @Staff('catalog.edit')
  editCatalog(): { ok: boolean } {
    return { ok: true };
  }

  @Post('accounts')
  @Staff('account.destroy', { recentMfa: true })
  destroyAccount(): { ok: boolean } {
    return { ok: true };
  }

  @Get('second-factor')
  @Staff(null, { stage: 'mfa_pending' })
  secondFactor(): StaffPrincipal {
    return getStaffPrincipal(this.cls);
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

it('responds 401 without an admin session cookie', async () => {
  const res = await testApp.request().get('/admin/probe/overview').expect(401);
  expect(res.body).toMatchObject({ code: 'admin_session_expired' });
});

it('exposes the staff principal to the route', async () => {
  const reviewer = await reviewerAgent(testApp);
  const res = await reviewer.agent.get('/admin/probe/overview').expect(200);
  expect(res.body).toEqual({
    memberId: reviewer.member.id,
    role: 'reviewer',
    sessionId: reviewer.sessionId,
    stage: 'active',
  });
});

it('responds 403 mfa_required while the session waits for the second factor', async () => {
  const pending = await founderAgent(testApp, { stage: 'mfa_pending' });
  const res = await pending.agent.get('/admin/probe/overview').expect(403);
  expect(res.body).toMatchObject({ code: 'mfa_required' });
  const allowed = await pending.agent.get('/admin/probe/second-factor').expect(200);
  expect(allowed.body).toMatchObject({ stage: 'mfa_pending' });
});

it('responds 403 forbidden to a reviewer on a founder capability', async () => {
  const reviewer = await reviewerAgent(testApp);
  const founder = await founderAgent(testApp);
  const denied = await reviewer.mutate('post', '/admin/probe/catalog').expect(403);
  expect(denied.body).toMatchObject({ code: 'forbidden' });
  await reviewer.mutate('post', '/admin/probe/decisions').expect(201);
  await founder.mutate('post', '/admin/probe/catalog').expect(201);
});

it('refuses mutations without an allowed Origin or a valid csrf token', async () => {
  const founder = await founderAgent(testApp);
  const noOrigin = await founder.agent
    .post('/admin/probe/decisions')
    .set('x-admin-csrf', founder.csrfToken)
    .expect(403);
  expect(noOrigin.body).toMatchObject({ code: 'origin_not_allowed' });
  await founder.agent
    .post('/admin/probe/decisions')
    .set('Origin', 'https://evil.example')
    .set('x-admin-csrf', founder.csrfToken)
    .expect(403);
  const noCsrf = await founder.agent
    .post('/admin/probe/decisions')
    .set('Origin', founder.origin)
    .expect(403);
  expect(noCsrf.body).toMatchObject({ code: 'csrf_invalid' });
  const wrongCsrf = await founder.agent
    .post('/admin/probe/decisions')
    .set('Origin', founder.origin)
    .set('x-admin-csrf', 'forged')
    .expect(403);
  expect(wrongCsrf.body).toMatchObject({ code: 'csrf_invalid' });
});

it('requires a recent second factor on critical routes', async () => {
  const founder = await founderAgent(testApp);
  await founder.mutate('post', '/admin/probe/accounts').expect(201);
  await setStaffSessionDates(testApp, founder.sessionId, { mfaVerifiedAt: minutesBefore(11) });
  const res = await founder.mutate('post', '/admin/probe/accounts').expect(403);
  expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
});

it('does not mix student and admin sessions', async () => {
  const student = await createUser(testApp);
  const studentAgent = await signIn(testApp, student.email);
  await studentAgent.get('/auth/me').expect(200);
  const res = await studentAgent.get('/admin/probe/overview').expect(401);
  expect(res.body).toMatchObject({ code: 'admin_session_expired' });

  const founder = await founderAgent(testApp);
  const me = await founder.agent.get('/auth/me').expect(401);
  expect(me.body).toMatchObject({ code: 'unauthenticated' });
});

it('responds 401 on the next call after the member is revoked', async () => {
  const reviewer = await reviewerAgent(testApp);
  await reviewer.agent.get('/admin/probe/overview').expect(200);
  await revokeStaffMember(testApp, reviewer.member.id);
  const res = await reviewer.agent.get('/admin/probe/overview').expect(401);
  expect(res.body).toMatchObject({ code: 'admin_session_expired' });
});

it('expires idle and old sessions', async () => {
  const idle = await founderAgent(testApp);
  await setStaffSessionDates(testApp, idle.sessionId, { lastActivityAt: minutesBefore(30) });
  await idle.agent.get('/admin/probe/overview').expect(401);

  const old = await founderAgent(testApp);
  await setStaffSessionDates(testApp, old.sessionId, { absoluteExpiresAt: minutesBefore(1) });
  await old.agent.get('/admin/probe/overview').expect(401);
});

it('extends the session only on mutations or declared human activity', async () => {
  const founder = await founderAgent(testApp);
  const before = minutesBefore(5);
  await setStaffSessionDates(testApp, founder.sessionId, { lastActivityAt: before });
  await founder.agent.get('/admin/probe/overview').expect(200);
  expect((await staffSessionRow(testApp, founder.sessionId)).lastActivityAt).toEqual(before);
  await founder.agent.get('/admin/probe/overview').set('x-admin-activity', '1').expect(200);
  const touched = (await staffSessionRow(testApp, founder.sessionId)).lastActivityAt;
  expect(touched.getTime()).toBeGreaterThan(before.getTime());

  await setStaffSessionDates(testApp, founder.sessionId, { lastActivityAt: before });
  await founder.mutate('post', '/admin/probe/decisions').expect(201);
  const mutated = (await staffSessionRow(testApp, founder.sessionId)).lastActivityAt;
  expect(mutated.getTime()).toBeGreaterThan(before.getTime());
});
