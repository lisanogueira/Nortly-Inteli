import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { founderAgent, reviewerAgent, type StaffAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { CATALOG_WRITER_REPOSITORY } from '../content';
import { initialRevisionId } from '../content/domain/initial-revision';
import type {
  CatalogWriterRepository,
  WriterContent,
} from '../content/interfaces/catalog-writer.repository';
import { PrismaCatalogWriterRepository } from '../content/repositories/prisma-catalog-writer.repository';
import { DatabaseService } from '../database/database.service';
import { trailSchema } from '../trail/dtos/trail.dto';
import {
  careerDetailSchema,
  catalogDraftViewSchema,
  publishResultSchema,
} from './dtos/admin-catalog.dto';

let testApp: TestApp;

afterEach(async () => {
  await testApp.close();
});

let keySequence = 0;

function key(): string {
  keySequence += 1;
  return `publish-int-${keySequence.toString().padStart(6, '0')}`;
}

async function startApp(overrides: { provide: symbol; useValue: unknown }[] = []) {
  testApp = await createTestApp({ overrides });
  await seedTestCatalog(testApp);
}

async function newDraft(founder: StaffAgent, careerId = 'eixo-prova') {
  const res = await founder
    .mutate('post', `/admin/catalog/careers/${careerId}/drafts`)
    .set('Idempotency-Key', key())
    .send({})
    .expect(200);
  return catalogDraftViewSchema.parse(res.body);
}

interface EditableTask {
  originId?: string | null;
  title: string;
}

interface EditableContent {
  summary: string;
  stages: {
    title: string;
    originId?: string | null;
    tasks: EditableTask[];
    recommendation: { quote: string } | null;
  }[];
}

async function editDraft(
  founder: StaffAgent,
  draft: ReturnType<typeof catalogDraftViewSchema.parse>,
  edit: (content: EditableContent) => void,
) {
  const content = structuredClone(draft.content) as EditableContent;
  edit(content);
  const res = await founder
    .mutate('put', `/admin/catalog/drafts/${draft.id}`)
    .set('Idempotency-Key', `draft-${crypto.randomUUID()}`)
    .send({ content, version: draft.version })
    .expect(200);
  return catalogDraftViewSchema.parse(res.body);
}

function publish(founder: StaffAgent, draftId: string, body: object) {
  return founder
    .mutate('post', `/admin/catalog/drafts/${draftId}/publish`)
    .set('Idempotency-Key', key())
    .send(body);
}

function contentRows(stageIds: string[]) {
  return testApp.app.get(DatabaseService).transaction(async (tx) => ({
    stages: await tx.stage.findMany({ where: { id: { in: stageIds } }, orderBy: { id: 'asc' } }),
    tasks: await tx.task.findMany({
      where: { stageId: { in: stageIds } },
      orderBy: { id: 'asc' },
    }),
    questions: await tx.question.findMany({
      where: { task: { stageId: { in: stageIds } } },
      orderBy: { id: 'asc' },
    }),
    options: await tx.questionOption.findMany({
      where: { question: { task: { stageId: { in: stageIds } } } },
      orderBy: { id: 'asc' },
    }),
    materials: await tx.material.findMany({
      where: { stageId: { in: stageIds } },
      orderBy: { id: 'asc' },
    }),
    certifications: await tx.certification.findMany({
      where: { stageId: { in: stageIds } },
      orderBy: { id: 'asc' },
    }),
    recommendations: await tx.stageRecommendation.findMany({
      where: { stageId: { in: stageIds } },
      orderBy: { id: 'asc' },
    }),
  }));
}

describe('publishing a draft', () => {
  beforeEach(() => startApp());

  it('materializes the draft into a new current revision and supersedes the previous one', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    const saved = await editDraft(founder, draft, (content) => {
      content.summary = 'Resumo editado';
      const [stage] = content.stages;
      if (stage) stage.title = 'Etapa editada';
    });
    const res = await publish(founder, saved.id, { version: saved.version, note: 'Ajuste' }).expect(
      200,
    );
    const result = publishResultSchema.parse(res.body);
    expect(result.revision).toMatchObject({
      number: 2,
      status: 'published',
      publishedBy: { id: founder.member.id },
      enrolledCount: 0,
    });
    expect(result.career).toMatchObject({
      id: 'eixo-prova',
      currentRevision: { id: result.revision.id, number: 2 },
      openDrafts: 0,
    });
    const detail = careerDetailSchema.parse(
      (await founder.agent.get('/admin/catalog/careers/eixo-prova').expect(200)).body,
    );
    expect(detail.revisions.map((row) => [row.number, row.status])).toEqual([
      [2, 'published'],
      [1, 'superseded'],
    ]);
    expect(detail.drafts).toEqual([]);
    const state = await testApp.app.get(DatabaseService).transaction(async (tx) => ({
      career: await tx.career.findUniqueOrThrow({ where: { id: 'eixo-prova' } }),
      revision: await tx.catalogRevision.findUniqueOrThrow({ where: { id: result.revision.id } }),
      stages: await tx.stage.findMany({
        where: { revisionId: result.revision.id },
        orderBy: { index: 'asc' },
      }),
      audits: await tx.auditEvent.findMany({ where: { action: 'catalog.published' } }),
    }));
    expect(state.career).toMatchObject({
      currentRevisionId: result.revision.id,
      summary: 'Resumo editado',
      totalStages: 2,
    });
    expect(state.revision).toMatchObject({
      basedOnRevisionId: initialRevisionId('eixo-prova'),
      totalStages: 2,
    });
    expect(state.stages.map((stage) => stage.title)).toEqual(['Etapa editada', 'Etapa be-s2']);
    expect(state.stages.every((stage) => !['be-s1', 'be-s2'].includes(stage.id))).toBe(true);
    expect(state.audits).toEqual([
      expect.objectContaining({
        targetId: 'eixo-prova',
        reason: 'Ajuste',
        after: expect.objectContaining({ number: 2, revisionId: result.revision.id }) as unknown,
      }),
    ]);
  });

  it('leaves the rows of the old revision identical and moves students to the new one', async () => {
    const founder = await founderAgent(testApp);
    const student = await onboardedAgent(testApp, { email: 'antiga@nortly.dev' });
    const before = await contentRows(['be-s1', 'be-s2']);
    const trailBefore = trailSchema.parse((await student.agent.get('/trail').expect(200)).body);
    const draft = await newDraft(founder);
    const saved = await editDraft(founder, draft, (content) => {
      content.summary = 'Resumo editado';
    });
    await publish(founder, saved.id, { version: saved.version }).expect(200);
    expect(await contentRows(['be-s1', 'be-s2'])).toEqual(before);
    const trailAfter = trailSchema.parse((await student.agent.get('/trail').expect(200)).body);
    expect(trailBefore.stage?.id).toBe('be-s1');
    expect(trailAfter.stage?.id).not.toBe('be-s1');
    expect(trailAfter.stage).toMatchObject({ title: trailBefore.stage?.title, tasksDone: 0 });
    expect(trailAfter.tasks.map((task) => task.title)).toEqual(
      trailBefore.tasks.map((task) => task.title),
    );
  });

  it('refuses a draft with pending issues with 422 and the issues', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    const saved = await editDraft(founder, draft, (content) => {
      content.summary = '';
    });
    const res = await publish(founder, saved.id, { version: saved.version }).expect(422);
    expect(res.body).toMatchObject({
      code: 'draft_not_publishable',
      details: { issues: [expect.objectContaining({ code: 'required', path: ['summary'] })] },
    });
    const revisions = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.catalogRevision.count({ where: { careerId: 'eixo-prova' } }));
    expect(revisions).toBe(1);
  });

  it('answers stale_version, 404 and refuses a reviewer', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    const stale = await publish(founder, draft.id, { version: 7 }).expect(409);
    expect(stale.body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 1, status: 'open' },
    });
    const missing = await publish(founder, 'ghost', { version: 1 }).expect(404);
    expect(missing.body).toMatchObject({ code: 'draft_not_found' });
    const reviewer = await reviewerAgent(testApp);
    await publish(reviewer, draft.id, { version: 1 }).expect(403);
  });
});

describe('a failure while publishing', () => {
  class FailingWriter implements CatalogWriterRepository {
    private readonly real = new PrismaCatalogWriterRepository();
    lockCareer = this.real.lockCareer.bind(this.real);
    currentRevision = this.real.currentRevision.bind(this.real);
    lastRevisionNumber = this.real.lastRevisionNumber.bind(this.real);
    existingUserIds = this.real.existingUserIds.bind(this.real);
    insertRevision = this.real.insertRevision.bind(this.real);
    makeCurrent = this.real.makeCurrent.bind(this.real);
    carryRecommendationState = this.real.carryRecommendationState.bind(this.real);

    async insertContent(
      tx: Parameters<CatalogWriterRepository['insertContent']>[0],
      content: WriterContent,
    ): Promise<void> {
      await this.real.insertContent(tx, {
        stages: content.stages,
        tasks: [],
        questions: [],
        options: [],
        materials: [],
        certifications: [],
        recommendations: [],
      });
      throw new Error('forced failure');
    }
  }

  beforeEach(() =>
    startApp([{ provide: CATALOG_WRITER_REPOSITORY, useValue: new FailingWriter() }]),
  );

  it('keeps the previous revision current and writes nothing', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    const counts = () =>
      testApp.app.get(DatabaseService).transaction(async (tx) => ({
        revisions: await tx.catalogRevision.count(),
        stages: await tx.stage.count(),
        career: await tx.career.findUniqueOrThrow({ where: { id: 'eixo-prova' } }),
        audits: await tx.auditEvent.count({ where: { action: 'catalog.published' } }),
        draft: await tx.catalogDraft.findUniqueOrThrow({ where: { id: draft.id } }),
      }));
    const before = await counts();
    await publish(founder, draft.id, { version: 1 }).expect(500);
    const after = await counts();
    expect(after.revisions).toBe(before.revisions);
    expect(after.stages).toBe(before.stages);
    expect(after.career.currentRevisionId).toBe(initialRevisionId('eixo-prova'));
    expect(after.audits).toBe(0);
    expect(after.draft.discardedAt).toBeNull();
  });
});

describe('lineage and recommendation state across revisions', () => {
  beforeEach(() => startApp());

  function firstStage(content: EditableContent): EditableContent['stages'][number] {
    const [stage] = content.stages;
    if (!stage) throw new Error('draft without stages');
    return stage;
  }

  function firstTask(content: EditableContent): EditableTask {
    const [task] = firstStage(content).tasks;
    if (!task) throw new Error('draft without tasks');
    return task;
  }

  it('lists origin issues on a draft of a published career', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    expect(draft.issues).toEqual([]);
    const saved = await editDraft(founder, draft, (content) => {
      delete firstTask(content).originId;
    });
    expect(saved.issues).toEqual([
      expect.objectContaining({
        code: 'origin_required',
        path: ['stages', 0, 'tasks', 0, 'originId'],
      }),
    ]);
    const detail = careerDetailSchema.parse(
      (await founder.agent.get('/admin/catalog/careers/eixo-prova').expect(200)).body,
    );
    expect(detail.drafts[0]?.issues.map((issue) => issue.code)).toEqual(['origin_required']);
  });

  it('publishes a revision that keeps the lineage of preserved items', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    const saved = await editDraft(founder, draft, (content) => {
      const stage = firstStage(content);
      stage.tasks.push({ ...structuredClone(firstTask(content)), originId: null, title: 'Nova' });
    });
    const res = await publish(founder, saved.id, { version: saved.version }).expect(200);
    const result = publishResultSchema.parse(res.body);
    const stages = await testApp.app.get(DatabaseService).transaction((tx) =>
      tx.stage.findMany({
        where: { revisionId: result.revision.id },
        orderBy: { index: 'asc' },
        include: { tasks: { orderBy: { position: 'asc' } } },
      }),
    );
    expect(stages.map((stage) => stage.lineageId)).toEqual(['be-s1', 'be-s2']);
    expect(stages[0]?.tasks.map((task) => task.lineageId)).toEqual([
      'be-t1',
      'be-t2',
      stages[0]?.tasks[2]?.id,
    ]);
    expect(stages[0]?.tasks[2]?.id).not.toBe('be-t1');
    expect(stages[1]?.tasks.map((task) => task.lineageId)).toEqual(['be-t3', 'be-t4']);
  });

  it('refuses to publish without originId', async () => {
    const founder = await founderAgent(testApp);
    const draft = await newDraft(founder);
    const saved = await editDraft(founder, draft, (content) => {
      delete firstStage(content).originId;
    });
    const res = await publish(founder, saved.id, { version: saved.version }).expect(422);
    expect(res.body).toMatchObject({
      code: 'draft_not_publishable',
      details: {
        issues: [
          expect.objectContaining({ code: 'origin_required', path: ['stages', 0, 'originId'] }),
        ],
      },
    });
  });

  async function hideAndMarkHelped(): Promise<void> {
    const student = await onboardedAgent(testApp, { email: 'ajuda@nortly.dev' });
    await testApp.app.get(DatabaseService).transaction(async (tx) => {
      const recommendation = await tx.stageRecommendation.findFirstOrThrow();
      await tx.stageRecommendation.update({
        where: { id: recommendation.id },
        data: { hiddenAt: new Date() },
      });
      await tx.recommendationFeedback.create({
        data: {
          recommendationId: recommendation.id,
          userId: student.user.id,
          helped: true,
          reported: false,
          updatedAt: new Date(),
        },
      });
    });
  }

  function newRecommendation(revisionId: string) {
    return testApp.app.get(DatabaseService).transaction(async (tx) => {
      const row = await tx.stageRecommendation.findFirstOrThrow({
        where: { stage: { revisionId } },
        include: { feedback: true },
      });
      return row;
    });
  }

  it('keeps a hidden recommendation hidden after a new revision', async () => {
    const founder = await founderAgent(testApp);
    await hideAndMarkHelped();
    const draft = await newDraft(founder);
    const res = await publish(founder, draft.id, { version: draft.version }).expect(200);
    const result = publishResultSchema.parse(res.body);
    const carried = await newRecommendation(result.revision.id);
    expect(carried.hiddenAt).not.toBeNull();
    expect(carried.feedback.map((row) => [row.helped, row.reported])).toEqual([[true, false]]);
  });

  it('moves an open moderation case to the carried recommendation', async () => {
    const founder = await founderAgent(testApp);
    const previous = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.stageRecommendation.findFirstOrThrow());
    await testApp.app.get(DatabaseService).transaction(async (tx) => {
      const base = {
        targetType: 'recommendation' as const,
        targetId: previous.id,
        reportCount: 1,
        reasons: [],
        openedAt: new Date(),
        dueAt: new Date(Date.now() + 86_400_000),
      };
      await tx.moderationCase.create({ data: { id: 'case-open', status: 'open', ...base } });
      await tx.moderationCase.create({
        data: { id: 'case-done', status: 'resolved', resolution: 'ignored', ...base },
      });
    });
    const draft = await newDraft(founder);
    const res = await publish(founder, draft.id, { version: draft.version }).expect(200);
    const carried = await newRecommendation(publishResultSchema.parse(res.body).revision.id);
    const cases = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.moderationCase.findMany({ orderBy: { id: 'asc' } }));
    expect(cases.map((row) => [row.id, row.targetId])).toEqual([
      ['case-done', previous.id],
      ['case-open', carried.id],
    ]);
  });

  it('starts a clean recommendation when the quote changes', async () => {
    const founder = await founderAgent(testApp);
    await hideAndMarkHelped();
    const draft = await newDraft(founder);
    const saved = await editDraft(founder, draft, (content) => {
      const { recommendation } = firstStage(content);
      if (recommendation) recommendation.quote = 'Citação nova';
    });
    const res = await publish(founder, saved.id, { version: saved.version }).expect(200);
    const result = publishResultSchema.parse(res.body);
    const fresh = await newRecommendation(result.revision.id);
    expect(fresh.hiddenAt).toBeNull();
    expect(fresh.feedback).toEqual([]);
  });
});
