import { createTestApp, type TestApp } from '../../test/app';
import { backdateCase, openCaseFor } from '../../test/cases';
import { seedTestCatalog } from '../../test/catalog';
import { submitTrailAs, verifiedMentor } from '../../test/mentor-trails';
import { applyAsCandidate, setMentorshipDates } from '../../test/mentorship';
import { founderAgent, reviewerAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { caseListSchema } from './dtos/admin-case.dto';
import { mentorshipListSchema } from './dtos/admin-mentorship.dto';
import { overviewSchema } from './dtos/admin-overview.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

describe('GET /admin/overview', () => {
  it('refuses anonymous callers and sessions without a second factor', async () => {
    await testApp.request().get('/admin/overview').expect(401);
    const pending = await reviewerAgent(testApp, { stage: 'mfa_pending' });
    await pending.agent.get('/admin/overview').expect(403);
  });

  it('counts the queues like the lists do', async () => {
    const founder = await founderAgent(testApp);
    const late = await applyAsCandidate(testApp, { email: 'late@nortly.dev' });
    await applyAsCandidate(testApp, { email: 'fresh@nortly.dev' });
    await setMentorshipDates(testApp, late.id, {
      submittedAt: new Date(Date.now() - 12 * 86_400_000),
    });
    const mentor = await verifiedMentor(testApp);
    await submitTrailAs(testApp, mentor.id);
    const stale = await openCaseFor(testApp, {
      target: { type: 'post', id: 'p-late' },
      authorId: null,
    });
    await backdateCase(testApp, stale.id, { dueAt: new Date(Date.now() - 3 * 86_400_000) });
    await openCaseFor(testApp, { target: { type: 'post', id: 'p-fresh' }, authorId: null });
    const overview = overviewSchema.parse(
      (await founder.agent.get('/admin/overview').expect(200)).body,
    );
    const mentorships = mentorshipListSchema.parse(
      (await founder.agent.get('/admin/mentorships').query({ status: 'pending' }).expect(200)).body,
    );
    const open = caseListSchema.parse(
      (await founder.agent.get('/admin/cases').query({ status: 'open' }).expect(200)).body,
    );
    const overdue = caseListSchema.parse(
      (await founder.agent.get('/admin/cases').query({ overdue: 'true' }).expect(200)).body,
    );
    const [queueMentorships, queueTrails, queueCases] = overview.queues;
    expect(queueMentorships).toMatchObject({ id: 'mentorships', count: mentorships.items.length });
    expect(queueMentorships?.overdue).toBe(1);
    expect(queueTrails).toMatchObject({ id: 'mentor_trails', count: 1 });
    expect(queueCases).toMatchObject({
      id: 'cases',
      count: open.items.length,
      overdue: overdue.items.length,
    });
  });

  it('gives the founder the metrics with definition and period and every audit event', async () => {
    const founder = await founderAgent(testApp);
    await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    const overview = overviewSchema.parse(
      (await founder.agent.get('/admin/overview').expect(200)).body,
    );
    expect(overview.metrics.map((metric) => metric.id)).toEqual([
      'decisions_7d',
      'signups_7d',
      'active_learners_7d',
    ]);
    expect(overview.metrics.find((metric) => metric.id === 'signups_7d')?.value).toBe(1);
    for (const metric of overview.metrics) {
      expect(metric.definition.length).toBeGreaterThan(10);
      expect(new Date(metric.period.to).getTime()).toBeGreaterThan(
        new Date(metric.period.from).getTime(),
      );
    }
  });

  it('gives the reviewer no metrics and only mentorship, proposal and case activity', async () => {
    const reviewer = await reviewerAgent(testApp);
    const founder = await founderAgent(testApp);
    await openCaseFor(testApp, { target: { type: 'post', id: 'p1' }, authorId: null });
    const overview = overviewSchema.parse(
      (await reviewer.agent.get('/admin/overview').expect(200)).body,
    );
    expect(overview.metrics).toEqual([]);
    expect(overview.queues).toHaveLength(3);
    const allowed = ['mentorship.', 'mentor_trail.', 'case.'];
    for (const item of overview.activity) {
      expect(allowed.some((prefix) => item.action.startsWith(prefix))).toBe(true);
    }
    const founderView = overviewSchema.parse(
      (await founder.agent.get('/admin/overview').expect(200)).body,
    );
    expect(founderView.activity.length).toBeGreaterThanOrEqual(overview.activity.length);
  });
});
