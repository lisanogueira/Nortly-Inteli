import { createTestApp, type TestApp } from '../../test/app';
import { insertSubscription } from '../../test/billing';
import { openCaseFor } from '../../test/cases';
import { seedTestCatalog } from '../../test/catalog';
import { markClosed } from '../../test/social';
import { founderAgent, reviewerAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { AccountAccess } from '../auth';
import { DatabaseService } from '../database/database.service';
import { adminUserDetailSchema, adminUserListSchema } from './dtos/admin-user.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

describe('GET /admin/users', () => {
  it('requires a staff session and refuses the reviewer and students', async () => {
    await testApp.request().get('/admin/users?q=ana').expect(401);
    const student = await onboardedAgent(testApp);
    await student.agent.get('/admin/users?q=ana').expect(401);
    const reviewer = await reviewerAgent(testApp);
    const res = await reviewer.agent.get('/admin/users?q=ana').expect(403);
    expect(res.body).toMatchObject({ code: 'forbidden' });
  });

  it('rejects a query shorter than three characters', async () => {
    const founder = await founderAgent(testApp);
    const res = await founder.agent.get('/admin/users?q=an').expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_query' });
    await founder.agent.get('/admin/users?q=').expect(422);
  });

  it('searches by the prefix of the email and of the name, with plan and status', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana Souza' });
    const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Beatriz' });
    await insertSubscription(testApp, bia.user.id);
    const byEmail = adminUserListSchema.parse(
      (await founder.agent.get('/admin/users?q=BIA').expect(200)).body,
    );
    expect(byEmail.items).toHaveLength(1);
    expect(byEmail.items[0]).toMatchObject({
      id: bia.user.id,
      email: 'bia@nortly.dev',
      plan: 'paid',
      status: 'open',
      version: 1,
    });
    const byName = adminUserListSchema.parse(
      (await founder.agent.get('/admin/users?q=ana%20sou').expect(200)).body,
    );
    expect(byName.items.map((item) => item.id)).toEqual([ana.user.id]);
  });

  it('projects no profile, AI or resume field', async () => {
    const founder = await founderAgent(testApp);
    await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    const res = await founder.agent.get('/admin/users?q=ana').expect(200);
    const item = (res.body as { items: Record<string, unknown>[] }).items[0] ?? {};
    expect(Object.keys(item).sort()).toEqual([
      'createdAt',
      'email',
      'id',
      'name',
      'plan',
      'status',
      'version',
    ]);
  });

  it('filters by the computed status', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev' });
    const caio = await onboardedAgent(testApp, { email: 'caio@nortly.dev' });
    const database = testApp.app.get(DatabaseService);
    await database.transaction((tx) =>
      testApp.app.get(AccountAccess).suspend(
        tx,
        {
          userId: ana.user.id,
          reason: 'Motivo da suspensão',
          caseId: null,
          actorId: 's',
          expectedVersion: null,
          days: 3,
        },
        new Date(),
      ),
    );
    await database.transaction((tx) =>
      testApp.app.get(AccountAccess).ban(
        tx,
        {
          userId: bia.user.id,
          reason: 'Motivo do banimento',
          caseId: null,
          actorId: 's',
          expectedVersion: null,
        },
        new Date(),
      ),
    );
    await markClosed(testApp, caio.user.id);
    const ids = async (status: string) =>
      adminUserListSchema
        .parse((await founder.agent.get(`/admin/users?status=${status}`).expect(200)).body)
        .items.map((item) => item.id);
    await expect(ids('suspended')).resolves.toEqual([ana.user.id]);
    await expect(ids('banned')).resolves.toEqual([bia.user.id]);
    await expect(ids('closed')).resolves.toEqual([caio.user.id]);
    await database.transaction((tx) =>
      tx.accountSanction.updateMany({
        where: { userId: ana.user.id },
        data: { endsAt: new Date(Date.now() - 60_000) },
      }),
    );
    await expect(ids('suspended')).resolves.toEqual([]);
    await expect(ids('open')).resolves.toContain(ana.user.id);
  });

  it('pages with a cursor and rejects it under another query', async () => {
    const founder = await founderAgent(testApp);
    for (const email of ['a1@nortly.dev', 'a2@nortly.dev', 'a3@nortly.dev']) {
      await onboardedAgent(testApp, { email });
    }
    const first = adminUserListSchema.parse(
      (await founder.agent.get('/admin/users?limit=2').expect(200)).body,
    );
    const second = adminUserListSchema.parse(
      (await founder.agent.get(`/admin/users?limit=2&cursor=${first.nextCursor ?? ''}`).expect(200))
        .body,
    );
    expect(new Set([...first.items, ...second.items].map((item) => item.id)).size).toBe(4);
    await founder.agent.get(`/admin/users?q=a1@&cursor=${first.nextCursor ?? ''}`).expect(422);
  });
});

describe('GET /admin/users/:userId', () => {
  it('requires a founder session', async () => {
    await testApp.request().get('/admin/users/any').expect(401);
    const reviewer = await reviewerAgent(testApp);
    await reviewer.agent.get('/admin/users/any').expect(403);
  });

  it('answers the contract keys with career, sanctions, cases and no purge date', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
    await openCaseFor(testApp, { target: { type: 'post', id: 'p1' }, authorId: ana.user.id });
    await testApp.app.get(DatabaseService).transaction((tx) =>
      testApp.app.get(AccountAccess).suspend(
        tx,
        {
          userId: ana.user.id,
          reason: 'Motivo da suspensão',
          caseId: null,
          actorId: 'staff',
          expectedVersion: null,
          days: 3,
        },
        new Date(),
      ),
    );
    const res = await founder.agent.get(`/admin/users/${ana.user.id}`).expect(200);
    const detail = adminUserDetailSchema.parse(res.body);
    expect(Object.keys(res.body as object).sort()).toEqual([
      'career',
      'cases',
      'createdAt',
      'email',
      'id',
      'name',
      'onboardingCompleted',
      'plan',
      'purgeAt',
      'sanctions',
      'status',
      'version',
    ]);
    expect(detail).toMatchObject({
      status: 'suspended',
      version: 2,
      career: { id: 'eixo-prova', name: 'Back-end' },
      onboardingCompleted: true,
      purgeAt: null,
    });
    expect(detail.sanctions).toHaveLength(1);
    expect(detail.cases).toHaveLength(1);
  });

  it('shows the purge date of a closed account', async () => {
    const founder = await founderAgent(testApp);
    const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    await markClosed(testApp, ana.user.id);
    const detail = adminUserDetailSchema.parse(
      (await founder.agent.get(`/admin/users/${ana.user.id}`).expect(200)).body,
    );
    expect(detail.status).toBe('closed');
    expect(detail.purgeAt).not.toBeNull();
  });

  it('answers 404 user_not_found', async () => {
    const founder = await founderAgent(testApp);
    const res = await founder.agent.get('/admin/users/unknown').expect(404);
    expect(res.body).toMatchObject({ code: 'user_not_found' });
  });
});
