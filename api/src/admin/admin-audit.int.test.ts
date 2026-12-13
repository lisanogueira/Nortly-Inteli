import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { applyAsCandidate, decideOverHttp } from '../../test/mentorship';
import { founderAgent, reviewerAgent, type StaffAgent } from '../../test/staff';
import { auditListSchema } from './dtos/admin-audit.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function list(founder: StaffAgent, query: string) {
  const res = await founder.agent.get(`/admin/audit${query}`).expect(200);
  return auditListSchema.parse(res.body);
}

async function decidedTwice() {
  const reviewer = await reviewerAgent(testApp, { name: 'Rita' });
  const first = await applyAsCandidate(testApp, { name: 'Ana' });
  const second = await applyAsCandidate(testApp, { name: 'Bia' });
  await decideOverHttp(reviewer, first.id, 'verified').expect(200);
  await decideOverHttp(reviewer, second.id, 'refused').expect(200);
  return { reviewer, first, second };
}

it('lists the events for the founder with the actor name and filters', async () => {
  const { reviewer, first, second } = await decidedTwice();
  const founder = await founderAgent(testApp);
  const all = await list(founder, '?targetType=mentorship');
  expect(all.items.map((item) => item.target.id)).toEqual([second.id, first.id]);
  expect(all.items[0]).toMatchObject({
    action: 'mentorship.decided',
    actor: { id: reviewer.member.id, name: 'Rita', role: 'reviewer' },
    target: { type: 'mentorship', id: second.id, label: null },
    reason: 'Perfil sem experiência na área',
    before: { status: 'pending', version: 1 },
    after: { status: 'refused', version: 2 },
  });
  const byTarget = await list(founder, `?targetId=${first.id}`);
  expect(byTarget.items).toHaveLength(1);
  const byActor = await list(founder, `?actorId=${reviewer.member.id}&action=mentorship.decided`);
  expect(byActor.items).toHaveLength(2);
  const future = encodeURIComponent(new Date(Date.now() + 60_000).toISOString());
  expect((await list(founder, `?from=${future}`)).items).toHaveLength(0);
  expect((await list(founder, `?to=${future}&targetType=mentorship`)).items).toHaveLength(2);
});

it('pages with an opaque cursor', async () => {
  const { first, second } = await decidedTwice();
  const founder = await founderAgent(testApp);
  const page = await list(founder, '?targetType=mentorship&limit=1');
  expect(page.items.map((item) => item.target.id)).toEqual([second.id]);
  const next = await list(
    founder,
    `?targetType=mentorship&limit=1&cursor=${page.nextCursor ?? ''}`,
  );
  expect(next.items.map((item) => item.target.id)).toEqual([first.id]);
  expect(next.nextCursor).toBeNull();
  const invalid = await founder.agent.get('/admin/audit?cursor=nope').expect(422);
  expect(invalid.body).toMatchObject({ code: 'invalid_query' });
  const badDate = await founder.agent.get('/admin/audit?from=yesterday').expect(422);
  expect(badDate.body).toMatchObject({ code: 'invalid_query' });
});

it('refuses the reviewer', async () => {
  const reviewer = await reviewerAgent(testApp);
  const res = await reviewer.agent.get('/admin/audit').expect(403);
  expect(res.body).toMatchObject({ code: 'forbidden' });
});

it('has no route to change or delete an event', async () => {
  await decidedTwice();
  const founder = await founderAgent(testApp);
  const [event] = (await list(founder, '?limit=1')).items;
  await founder
    .mutate('put', `/admin/audit/${event?.id ?? 'x'}`)
    .send({ reason: 'x' })
    .expect(404);
  await founder.mutate('delete', `/admin/audit/${event?.id ?? 'x'}`).expect(404);
  await founder.mutate('delete', '/admin/audit').expect(404);
});
