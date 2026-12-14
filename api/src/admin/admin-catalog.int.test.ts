import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { publishSecondRevision } from '../../test/catalog-revisions';
import { founderAgent, reviewerAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { initialRevisionId } from '../content/domain/initial-revision';
import { DatabaseService } from '../database/database.service';
import {
  careerAdminItemSchema,
  careerDetailSchema,
  catalogDraftViewSchema,
} from './dtos/admin-catalog.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

describe('GET /admin/catalog/careers', () => {
  it('refuses a reviewer and anonymous callers', async () => {
    const reviewer = await reviewerAgent(testApp);
    const res = await reviewer.agent.get('/admin/catalog/careers').expect(403);
    expect(res.body).toMatchObject({ code: 'forbidden' });
    await reviewer.agent.get('/admin/catalog/careers/eixo-prova').expect(403);
    await testApp.request().get('/admin/catalog/careers').expect(401);
  });

  it('lists the careers by position with revision, enrollments and open drafts', async () => {
    const founder = await founderAgent(testApp);
    await onboardedAgent(testApp, { email: 'a@nortly.dev' });
    await onboardedAgent(testApp, { email: 'b@nortly.dev' });
    await onboardedAgent(testApp, { email: 'c@nortly.dev', careerId: 'eixo-perfil' });
    const res = await founder.agent.get('/admin/catalog/careers').expect(200);
    const items = careerAdminItemSchema.array().parse(res.body);
    expect(items.map((item) => [item.id, item.enrolledCount, item.openDrafts])).toEqual([
      ['eixo-prova', 2, 0],
      ['eixo-perfil', 1, 0],
      ['simulado-adaptativo', 0, 0],
    ]);
    expect(items[0]).toMatchObject({
      published: true,
      position: 1,
      currentRevision: { id: initialRevisionId('eixo-prova'), number: 1 },
    });
    expect(items[2]).toMatchObject({ published: false, currentRevision: null });
  });
});

describe('GET /admin/catalog/careers/:careerId', () => {
  it('puts the career enrollments on the current revision', async () => {
    const founder = await founderAgent(testApp);
    await onboardedAgent(testApp, { email: 'a@nortly.dev' });
    await onboardedAgent(testApp, { email: 'b@nortly.dev' });
    const second = await publishSecondRevision(testApp);
    await onboardedAgent(testApp, { email: 'c@nortly.dev' });
    const res = await founder.agent.get('/admin/catalog/careers/eixo-prova').expect(200);
    const detail = careerDetailSchema.parse(res.body);
    expect(detail.enrolledCount).toBe(3);
    expect(detail.currentRevision?.id).toBe(second.revisionId);
    expect(detail.revisions.map((row) => [row.number, row.status, row.enrolledCount])).toEqual([
      [2, 'published', 3],
      [1, 'superseded', 0],
    ]);
  });

  it('shows open drafts with issues and hides discarded ones', async () => {
    const founder = await founderAgent(testApp);
    const create = (id: string, discardedAt: Date | null) =>
      testApp.app.get(DatabaseService).transaction((tx) =>
        tx.catalogDraft.create({
          data: {
            id,
            careerId: 'eixo-prova',
            content: { summary: '', dayToDay: [], stages: [] },
            createdBy: founder.member.id,
            updatedBy: founder.member.id,
            createdAt: new Date(),
            updatedAt: new Date(),
            discardedAt,
          },
        }),
      );
    await create('draft-open', null);
    await create('draft-gone', new Date());
    const detail = careerDetailSchema.parse(
      (await founder.agent.get('/admin/catalog/careers/eixo-prova').expect(200)).body,
    );
    expect(detail.openDrafts).toBe(1);
    expect(detail.drafts).toHaveLength(1);
    expect(detail.drafts[0]).toMatchObject({
      id: 'draft-open',
      version: 1,
      updatedBy: { id: founder.member.id },
    });
    expect(detail.drafts[0]?.issues.length).toBeGreaterThan(0);
  });

  it('answers 404 career_not_found', async () => {
    const founder = await founderAgent(testApp);
    const res = await founder.agent.get('/admin/catalog/careers/ghost').expect(404);
    expect(res.body).toMatchObject({ code: 'career_not_found' });
  });
});

describe('POST /admin/catalog/careers', () => {
  const create = (founder: Awaited<ReturnType<typeof founderAgent>>, name: string, key: string) =>
    founder.mutate('post', '/admin/catalog/careers').set('Idempotency-Key', key).send({ name });

  it('creates an unpublished career at the next position with an empty draft', async () => {
    const founder = await founderAgent(testApp);
    const res = await create(founder, 'Ciência de Dados', 'career-key-001').expect(200);
    const item = careerAdminItemSchema.parse(res.body);
    expect(item).toMatchObject({
      id: 'ciencia-de-dados',
      published: false,
      position: 4,
      currentRevision: null,
      openDrafts: 1,
    });
    const detail = careerDetailSchema.parse(
      (await founder.agent.get('/admin/catalog/careers/ciencia-de-dados').expect(200)).body,
    );
    expect(detail.drafts[0]).toMatchObject({
      basedOnRevisionId: null,
      content: { summary: '', dayToDay: [], stages: [] },
    });
  });

  it('shows the new career as unavailable on onboarding and accepts the waitlist', async () => {
    const founder = await founderAgent(testApp);
    await create(founder, 'Segurança', 'career-key-002').expect(200);
    const list = await testApp.request().get('/onboarding/careers').expect(200);
    const career = (list.body as { careers: { id: string; published: boolean }[] }).careers.find(
      (entry) => entry.id === 'seguranca',
    );
    expect(career).toMatchObject({ published: false });
    await testApp.request().post('/onboarding/careers/seguranca/waitlist').expect(200);
  });

  it('audits the creation and refuses a reviewer, duplicates and missing keys', async () => {
    const founder = await founderAgent(testApp);
    await create(founder, 'Segurança', 'career-key-003').expect(200);
    const events = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.auditEvent.findMany({ where: { targetId: 'seguranca' } }));
    expect(events.map((event) => event.action)).toEqual(['catalog.career_created']);
    const again = await create(founder, 'Segurança', 'career-key-004').expect(409);
    expect(again.body).toMatchObject({ code: 'career_exists' });
    const noKey = await founder
      .mutate('post', '/admin/catalog/careers')
      .send({ name: 'Outra' })
      .expect(422);
    expect(noKey.body).toMatchObject({ code: 'invalid_idempotency_key' });
    const reviewer = await reviewerAgent(testApp);
    await create(reviewer, 'Outra', 'career-key-005').expect(403);
  });
});

describe('POST /admin/catalog/careers/:careerId/drafts', () => {
  const createDraft = (
    founder: Awaited<ReturnType<typeof founderAgent>>,
    careerId: string,
    body: object,
    key: string,
  ) =>
    founder
      .mutate('post', `/admin/catalog/careers/${careerId}/drafts`)
      .set('Idempotency-Key', key)
      .send(body);

  it('starts from the current revision and carries its content and origin ids', async () => {
    const founder = await founderAgent(testApp);
    const res = await createDraft(founder, 'eixo-prova', {}, 'draft-key-0001').expect(200);
    const view = catalogDraftViewSchema.parse(res.body);
    expect(view).toMatchObject({
      careerId: 'eixo-prova',
      basedOnRevisionId: initialRevisionId('eixo-prova'),
      sourceMentorTrailId: null,
      version: 1,
    });
    const content = view.content as {
      summary: string;
      stages: { originId: string; tasks: { originId: string }[] }[];
    };
    expect(content.summary).toBe('Resumo back-end');
    expect(content.stages.map((stage) => stage.originId)).toEqual(['be-s1', 'be-s2']);
    expect(content.stages[0]?.tasks.map((task) => task.originId)).toEqual(['be-t1', 'be-t2']);
  });

  it('restores an older revision without touching enrollments and audits the origin', async () => {
    const founder = await founderAgent(testApp);
    await onboardedAgent(testApp, { email: 'a@nortly.dev' });
    const second = await publishSecondRevision(testApp);
    const enrollments = () =>
      testApp.app.get(DatabaseService).transaction((tx) => tx.trailEnrollment.findMany());
    const before = await enrollments();
    const res = await createDraft(
      founder,
      'eixo-prova',
      { fromRevisionId: initialRevisionId('eixo-prova') },
      'draft-key-0002',
    ).expect(200);
    const view = catalogDraftViewSchema.parse(res.body);
    expect(view.basedOnRevisionId).toBe(initialRevisionId('eixo-prova'));
    expect(view.basedOnRevisionId).not.toBe(second.revisionId);
    expect(await enrollments()).toEqual(before);
    const events = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.auditEvent.findMany({ where: { targetId: view.id } }));
    expect(events).toEqual([
      expect.objectContaining({
        action: 'catalog.draft_created',
        after: { careerId: 'eixo-prova', basedOnRevisionId: initialRevisionId('eixo-prova') },
      }),
    ]);
  });

  it('starts empty for a career without revision and answers 404s', async () => {
    const founder = await founderAgent(testApp);
    const empty = catalogDraftViewSchema.parse(
      (await createDraft(founder, 'simulado-adaptativo', {}, 'draft-key-0003').expect(200)).body,
    );
    expect(empty).toMatchObject({ basedOnRevisionId: null, content: { stages: [] } });
    const noCareer = await createDraft(founder, 'ghost', {}, 'draft-key-0004').expect(404);
    expect(noCareer.body).toMatchObject({ code: 'career_not_found' });
    const noRevision = await createDraft(
      founder,
      'eixo-prova',
      { fromRevisionId: initialRevisionId('eixo-perfil') },
      'draft-key-0005',
    ).expect(404);
    expect(noRevision.body).toMatchObject({ code: 'revision_not_found' });
  });
});

describe('draft read, save and discard', () => {
  async function newDraft(founder: Awaited<ReturnType<typeof founderAgent>>, key: string) {
    const res = await founder
      .mutate('post', '/admin/catalog/careers/eixo-prova/drafts')
      .set('Idempotency-Key', key)
      .send({})
      .expect(200);
    return catalogDraftViewSchema.parse(res.body);
  }

  it('gets, saves incomplete content with issues and bumps the version', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder, 'draft-key-1001');
    expect(draft.issues).toEqual([]);
    const got = catalogDraftViewSchema.parse(
      (await founder.agent.get(`/admin/catalog/drafts/${draft.id}`).expect(200)).body,
    );
    expect(got).toEqual(draft);
    const content = { ...(draft.content as object), summary: '' };
    const saved = catalogDraftViewSchema.parse(
      (
        await founder
          .mutate('put', `/admin/catalog/drafts/${draft.id}`)
          .set('Idempotency-Key', `draft-${crypto.randomUUID()}`)
          .send({ content, version: 1 })
          .expect(200)
      ).body,
    );
    expect(saved.version).toBe(2);
    expect(saved.issues).toEqual([
      expect.objectContaining({ code: 'required', path: ['summary'] }),
    ]);
    expect(saved.updatedBy.id).toBe(founder.member.id);
  });

  it('answers 409 stale_version for an old version and 422 for a bad body', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder, 'draft-key-1002');
    await founder
      .mutate('put', `/admin/catalog/drafts/${draft.id}`)
      .set('Idempotency-Key', `draft-${crypto.randomUUID()}`)
      .send({ content: draft.content, version: 1 })
      .expect(200);
    const stale = await founder
      .mutate('put', `/admin/catalog/drafts/${draft.id}`)
      .set('Idempotency-Key', `draft-${crypto.randomUUID()}`)
      .send({ content: draft.content, version: 1 })
      .expect(409);
    expect(stale.body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 2, status: 'open' },
    });
    const bad = await founder
      .mutate('put', `/admin/catalog/drafts/${draft.id}`)
      .set('Idempotency-Key', `draft-${crypto.randomUUID()}`)
      .send({ content: { summary: 1 }, version: 2 })
      .expect(422);
    expect(bad.body).toMatchObject({ code: 'invalid_body' });
  });

  it('discards logically and then hides the draft', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder, 'draft-key-1003');
    const res = await founder
      .mutate('delete', `/admin/catalog/drafts/${draft.id}?version=1`)
      .set('Idempotency-Key', 'discard-key-1003')
      .expect(200);
    expect(res.body).toEqual({ ok: true });
    await founder.agent.get(`/admin/catalog/drafts/${draft.id}`).expect(404);
    const row = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.catalogDraft.findUniqueOrThrow({ where: { id: draft.id } }));
    expect(row.discardedAt).not.toBeNull();
    const detail = careerDetailSchema.parse(
      (await founder.agent.get('/admin/catalog/careers/eixo-prova').expect(200)).body,
    );
    expect(detail.drafts).toEqual([]);
    const events = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.auditEvent.findMany({ where: { targetId: draft.id } }));
    expect(events.map((event) => event.action).sort()).toEqual([
      'catalog.draft_created',
      'catalog.draft_discarded',
    ]);
  });

  it('refuses a reviewer and unknown drafts', async () => {
    const reviewer = await reviewerAgent(testApp);
    await reviewer.agent.get('/admin/catalog/drafts/any').expect(403);
    const founder = await founderAgent(testApp);
    const res = await founder.agent.get('/admin/catalog/drafts/ghost').expect(404);
    expect(res.body).toMatchObject({ code: 'draft_not_found' });
  });
});

describe('GET /admin/catalog/drafts/:draftId/preview', () => {
  it('returns the read-only projection and writes nothing about the student', async () => {
    const founder = await founderAgent(testApp);
    const draft = catalogDraftViewSchema.parse(
      (
        await founder
          .mutate('post', '/admin/catalog/careers/eixo-prova/drafts')
          .set('Idempotency-Key', 'draft-key-2001')
          .send({})
          .expect(200)
      ).body,
    );
    const counts = () =>
      testApp.app
        .get(DatabaseService)
        .transaction(async (tx) => [
          await tx.taskAttempt.count(),
          await tx.xpEvent.count(),
          await tx.studyActivity.count(),
          await tx.auditEvent.count(),
        ]);
    const before = await counts();
    const res = await founder.agent.get(`/admin/catalog/drafts/${draft.id}/preview`).expect(200);
    const preview = res.body as {
      stages: { number: number; tasks: { questions: { options: object[] }[] }[] }[];
    };
    expect(preview.stages.map((stage) => stage.number)).toEqual([1, 2]);
    expect(JSON.stringify(res.body)).not.toContain('correct');
    expect(preview.stages[0]?.tasks[0]?.questions[0]?.options).toEqual([
      { label: 'Opção 1' },
      { label: 'Opção 2' },
      { label: 'Opção 3' },
    ]);
    expect(await counts()).toEqual(before);
  });

  it('answers 404 and refuses a reviewer', async () => {
    const founder = await founderAgent(testApp);
    await founder.agent.get('/admin/catalog/drafts/ghost/preview').expect(404);
    const reviewer = await reviewerAgent(testApp);
    await reviewer.agent.get('/admin/catalog/drafts/ghost/preview').expect(403);
  });
});

describe('unpublish and republish', () => {
  const unpublish = (founder: Awaited<ReturnType<typeof founderAgent>>, id: string, key: string) =>
    founder
      .mutate('post', `/admin/catalog/careers/${id}/unpublish`)
      .set('Idempotency-Key', key)
      .send({ reason: 'Conteúdo em revisão' });
  const republish = (founder: Awaited<ReturnType<typeof founderAgent>>, id: string, key: string) =>
    founder
      .mutate('post', `/admin/catalog/careers/${id}/republish`)
      .set('Idempotency-Key', key)
      .send({});

  it('stops new enrollments but keeps enrolled students studying, then reopens', async () => {
    const founder = await founderAgent(testApp);
    const student = await onboardedAgent(testApp, { email: 'ativa@nortly.dev' });
    const off = careerAdminItemSchema.parse(
      (await unpublish(founder, 'eixo-prova', 'switch-key-1001').expect(200)).body,
    );
    expect(off.published).toBe(false);
    await student.agent.get('/trail').expect(200);
    await student.agent.get('/tasks/be-t1').expect(200);
    const blocked = await testApp
      .request()
      .post('/onboarding/register')
      .send({
        nickname: 'Bia',
        phone: '(11) 91234-5678',
        level: 'courses',
        startingPoint: 'studying',
        knowsGoal: true,
        careerId: 'eixo-prova',
        reminderTime: '19:30',
        discoveryAnswers: [],
        method: 'email',
        email: 'bia@nortly.dev',
        password: 'segredo123',
      })
      .expect(422);
    expect(blocked.body).toMatchObject({ code: 'career_unavailable' });
    const on = careerAdminItemSchema.parse(
      (await republish(founder, 'eixo-prova', 'switch-key-1002').expect(200)).body,
    );
    expect(on.published).toBe(true);
    const events = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.auditEvent.findMany({ where: { targetId: 'eixo-prova' } }));
    expect(events.map((event) => event.action).sort()).toEqual([
      'catalog.republished',
      'catalog.unpublished',
    ]);
    expect(events.find((event) => event.action === 'catalog.unpublished')?.reason).toBe(
      'Conteúdo em revisão',
    );
  });

  it('answers the state conflicts and refuses a career without revision', async () => {
    const founder = await founderAgent(testApp);
    const again = await republish(founder, 'eixo-prova', 'switch-key-1003').expect(409);
    expect(again.body).toMatchObject({ code: 'already_published' });
    await unpublish(founder, 'eixo-prova', 'switch-key-1004').expect(200);
    const twice = await unpublish(founder, 'eixo-prova', 'switch-key-1005').expect(409);
    expect(twice.body).toMatchObject({ code: 'already_unpublished' });
    const bare = await republish(founder, 'simulado-adaptativo', 'switch-key-1006').expect(409);
    expect(bare.body).toMatchObject({ code: 'no_current_revision' });
    const short = await founder
      .mutate('post', '/admin/catalog/careers/eixo-prova/unpublish')
      .set('Idempotency-Key', 'switch-key-1007')
      .send({ reason: 'curto' })
      .expect(422);
    expect(short.body).toMatchObject({ code: 'invalid_body' });
    await unpublish(await reviewerAgent(testApp), 'eixo-prova', 'switch-key-1008').expect(403);
  });
});
