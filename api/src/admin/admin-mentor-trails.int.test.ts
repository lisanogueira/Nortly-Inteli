import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import {
  decideTrailAs,
  decideTrailOverHttp,
  nextTrailKey,
  submitTrailAs,
  verifiedMentor,
} from '../../test/mentor-trails';
import { markClosed } from '../../test/social';
import { founderAgent, reviewerAgent, type StaffAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { initialRevisionId } from '../content/domain/initial-revision';
import { DatabaseService } from '../database/database.service';
import { catalogDraftViewSchema } from './dtos/admin-catalog.dto';
import { mentorTrailDetailSchema, mentorTrailListSchema } from './dtos/admin-mentor-trail.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function list(reviewer: StaffAgent, query: string) {
  const res = await reviewer.agent.get(`/admin/mentor-trails${query}`).expect(200);
  return mentorTrailListSchema.parse(res.body);
}

function setSubmittedAt(trailId: string, submittedAt: Date) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.mentorTrail.update({ where: { id: trailId }, data: { submittedAt } }));
}

describe('GET /admin/mentor-trails', () => {
  it('requires a staff session', async () => {
    await testApp.request().get('/admin/mentor-trails').expect(401);
  });

  it('pages the queue oldest first without repeating rows with equal dates', async () => {
    const reviewer = await reviewerAgent(testApp);
    const tiedAt = new Date('2026-10-21T12:00:00Z');
    const early = await verifiedMentor(testApp, { name: 'Primeira' });
    const earlyTrail = await submitTrailAs(testApp, early.id);
    await setSubmittedAt(earlyTrail, new Date('2026-10-20T12:00:00Z'));
    const tied: string[] = [];
    for (const name of ['Bia', 'Caio', 'Duda']) {
      const mentor = await verifiedMentor(testApp, { name });
      const trailId = await submitTrailAs(testApp, mentor.id);
      await setSubmittedAt(trailId, tiedAt);
      tied.push(trailId);
    }
    const first = await list(reviewer, '?status=review&limit=2');
    const second = await list(reviewer, `?status=review&limit=2&cursor=${first.nextCursor ?? ''}`);
    expect(second.nextCursor).toBeNull();
    const ids = [...first.items, ...second.items].map((item) => item.id);
    expect(ids).toEqual([earlyTrail, ...tied.sort()]);
    expect(first.items[0]).toMatchObject({
      name: 'Minha trilha',
      status: 'review',
      mentor: { id: early.id, name: 'Primeira' },
      career: { id: 'eixo-prova' },
      decidedAt: null,
      version: 1,
    });
  });

  it('hides trails of closed mentors', async () => {
    const reviewer = await reviewerAgent(testApp);
    const open = await verifiedMentor(testApp, { name: 'Aberta' });
    const closed = await verifiedMentor(testApp, { name: 'Fechada' });
    const openTrail = await submitTrailAs(testApp, open.id);
    await submitTrailAs(testApp, closed.id);
    await markClosed(testApp, closed.id);
    const page = await list(reviewer, '');
    expect(page.items.map((item) => item.id)).toEqual([openTrail]);
  });

  it('filters by status, mentor and career', async () => {
    const reviewer = await reviewerAgent(testApp);
    const ana = await verifiedMentor(testApp, { name: 'Ana' });
    const bia = await verifiedMentor(testApp, { name: 'Bia' });
    const anaTrail = await submitTrailAs(testApp, ana.id, { career: 'eixo-perfil' });
    const biaTrail = await submitTrailAs(testApp, bia.id, { career: 'eixo-prova' });
    await decideTrailAs(testApp, biaTrail, 'approved');
    expect((await list(reviewer, '?status=approved')).items.map((item) => item.id)).toEqual([
      biaTrail,
    ]);
    expect((await list(reviewer, `?mentorId=${ana.id}`)).items.map((item) => item.id)).toEqual([
      anaTrail,
    ]);
    expect((await list(reviewer, '?careerId=eixo-prova')).items.map((item) => item.id)).toEqual([
      biaTrail,
    ]);
    expect((await list(reviewer, '?status=review&careerId=eixo-prova')).items).toEqual([]);
  });

  it('answers invalid_query for bad filters, limit and cursors', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    await submitTrailAs(testApp, mentor.id);
    await submitTrailAs(testApp, (await verifiedMentor(testApp)).id);
    for (const query of ['?status=maybe', '?limit=0', '?limit=51', '?cursor=xxxx']) {
      const res = await reviewer.agent.get(`/admin/mentor-trails${query}`).expect(422);
      expect(res.body).toMatchObject({ code: 'invalid_query' });
    }
    const page = await list(reviewer, '?status=review&limit=1');
    const res = await reviewer.agent
      .get(`/admin/mentor-trails?limit=1&cursor=${page.nextCursor ?? ''}`)
      .expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_query' });
  });
});

describe('GET /admin/mentor-trails/:trailId', () => {
  it('returns the contract keys with previous proposals and decisions', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp, { name: 'Ana' });
    const first = await submitTrailAs(testApp, mentor.id, { name: 'Primeira' });
    const decisionId = await decideTrailAs(testApp, first, 'adjust');
    await setSubmittedAt(first, new Date('2026-10-01T12:00:00Z'));
    const second = await submitTrailAs(testApp, mentor.id, { name: 'Segunda' });
    const res = await reviewer.agent.get(`/admin/mentor-trails/${second}`).expect(200);
    const detail = mentorTrailDetailSchema.parse(res.body);
    expect(Object.keys(res.body as object).sort()).toEqual(
      [
        'id',
        'name',
        'status',
        'mentor',
        'career',
        'submittedAt',
        'decidedAt',
        'version',
        'steps',
        'previous',
        'decisions',
        'draftId',
        'undo',
      ].sort(),
    );
    expect(detail).toMatchObject({
      id: second,
      status: 'review',
      steps: ['APIs', 'Filas'],
      draftId: null,
      undo: null,
      decisions: [],
      previous: [{ id: first, status: 'adjust', submittedAt: '2026-10-01T12:00:00.000Z' }],
    });
    const decided = mentorTrailDetailSchema.parse(
      (await reviewer.agent.get(`/admin/mentor-trails/${first}`).expect(200)).body,
    );
    expect(decided.decisions).toEqual([
      expect.objectContaining({
        id: decisionId,
        decision: 'adjust',
        message: 'Detalhe melhor as etapas da trilha',
      }),
    ]);
    expect(decided.undo).toBeNull();
  });

  it('answers 404 trail_not_found', async () => {
    const reviewer = await reviewerAgent(testApp);
    const res = await reviewer.agent.get('/admin/mentor-trails/ghost').expect(404);
    expect(res.body).toMatchObject({ code: 'trail_not_found' });
  });

  it('answers 404 for the trail of a closed mentor', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    await markClosed(testApp, mentor.id);
    await reviewer.agent.get(`/admin/mentor-trails/${trailId}`).expect(404);
  });
});

describe('POST /admin/mentor-trails/:trailId/decision', () => {
  const message = 'Detalhe melhor as etapas da trilha';

  it('decides, records the message and notifies the mentor', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const res = await decideTrailOverHttp(reviewer, trailId, {
      decision: 'adjust',
      message,
    }).expect(200);
    const detail = mentorTrailDetailSchema.parse(res.body);
    expect(detail).toMatchObject({ id: trailId, status: 'adjust', version: 2 });
    expect(detail.decisions[0]).toMatchObject({ decision: 'adjust', message });
    expect(detail.undo).not.toBeNull();
    const stored = await testApp.app.get(DatabaseService).transaction(async (tx) => ({
      notifications: await tx.notification.findMany({
        where: { userId: mentor.id, dedupeKey: { startsWith: 'mentor-trail-decision:' } },
      }),
      audits: await tx.auditEvent.findMany({ where: { targetId: trailId } }),
    }));
    expect(stored.notifications).toHaveLength(1);
    expect(stored.audits).toEqual([expect.objectContaining({ action: 'mentor_trail.decided' })]);
  });

  it('answers the same stored response when the key is replayed', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const body = { decision: 'approved', version: 1 } as const;
    const first = await decideTrailOverHttp(reviewer, trailId, body, 'replay-key-01').expect(200);
    const second = await decideTrailOverHttp(reviewer, trailId, body, 'replay-key-01').expect(200);
    expect(second.body).toEqual(first.body);
    const conflict = await decideTrailOverHttp(
      reviewer,
      trailId,
      { decision: 'refused', message },
      'replay-key-01',
    ).expect(409);
    expect(conflict.body).toMatchObject({ code: 'idempotency_conflict' });
  });

  it('requires the idempotency key, a valid body and the message on adjust and refused', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const missingKey = await reviewer
      .mutate('post', `/admin/mentor-trails/${trailId}/decision`)
      .send({ decision: 'approved', version: 1 })
      .expect(422);
    expect(missingKey.body).toMatchObject({ code: 'invalid_idempotency_key' });
    const noMessage = await decideTrailOverHttp(reviewer, trailId, { decision: 'refused' }).expect(
      422,
    );
    expect(noMessage.body).toMatchObject({ code: 'invalid_body' });
    const unknown = await reviewer
      .mutate('post', `/admin/mentor-trails/${trailId}/decision`)
      .set('Idempotency-Key', 'unknown-key-01')
      .send({ decision: 'maybe', version: 1 })
      .expect(422);
    expect(unknown.body).toMatchObject({ code: 'invalid_body' });
  });

  it('answers 404, stale_version and not_in_review', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const ghost = await decideTrailOverHttp(reviewer, 'ghost', { decision: 'approved' }).expect(
      404,
    );
    expect(ghost.body).toMatchObject({ code: 'trail_not_found' });
    const stale = await decideTrailOverHttp(reviewer, trailId, {
      decision: 'approved',
      version: 9,
    }).expect(409);
    expect(stale.body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 1, status: 'review' },
    });
    await decideTrailOverHttp(reviewer, trailId, { decision: 'approved' }).expect(200);
    const again = await decideTrailOverHttp(reviewer, trailId, {
      decision: 'refused',
      message,
      version: 2,
    }).expect(409);
    expect(again.body).toMatchObject({ code: 'not_in_review' });
  });

  it('lets only one of two concurrent decisions win', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const [approve, refuse] = await Promise.all([
      decideTrailOverHttp(reviewer, trailId, { decision: 'approved' }),
      decideTrailOverHttp(reviewer, trailId, { decision: 'refused', message }),
    ]);
    expect([approve.status, refuse.status].sort()).toEqual([200, 409]);
  });

  it('does not change what the student sees when a trail is approved', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id, { career: 'eixo-prova' });
    const student = await onboardedAgent(testApp);
    const before = await student.agent.get('/trail').expect(200);
    await decideTrailOverHttp(reviewer, trailId, { decision: 'approved' }).expect(200);
    const after = await student.agent.get('/trail').expect(200);
    expect(after.body).toEqual(before.body);
  });
});

describe('POST /admin/mentor-trails/:trailId/decision/undo', () => {
  const message = 'Detalhe melhor as etapas da trilha';

  function undoOverHttp(
    reviewer: StaffAgent,
    trailId: string,
    body: { decisionId: string; version: number },
    key: string = nextTrailKey(),
  ) {
    return reviewer
      .mutate('post', `/admin/mentor-trails/${trailId}/decision/undo`)
      .set('Idempotency-Key', key)
      .send(body);
  }

  it('puts the proposal back in review inside the window', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const decided = mentorTrailDetailSchema.parse(
      (await decideTrailOverHttp(reviewer, trailId, { decision: 'refused', message }).expect(200))
        .body,
    );
    const decisionId = decided.undo?.decisionId ?? '';
    const res = await undoOverHttp(reviewer, trailId, { decisionId, version: 2 }).expect(200);
    const undone = mentorTrailDetailSchema.parse(res.body);
    expect(undone).toMatchObject({ status: 'review', decidedAt: null, version: 3, undo: null });
    expect(undone.decisions.map((entry) => entry.decision)).toEqual(['undo', 'refused']);
  });

  it('answers undo_expired after the window', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const decisionId = await decideTrailAs(
      testApp,
      trailId,
      'approved',
      new Date(Date.now() - 11 * 60_000),
    );
    const res = await undoOverHttp(reviewer, trailId, { decisionId, version: 2 }).expect(409);
    expect(res.body).toMatchObject({ code: 'undo_expired' });
  });

  it('answers undo_not_applicable once the mentor sent a new proposal', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const decisionId = await decideTrailAs(testApp, trailId, 'adjust');
    await setSubmittedAt(trailId, new Date(Date.now() - 60_000));
    await submitTrailAs(testApp, mentor.id, { name: 'Segunda' });
    const res = await undoOverHttp(reviewer, trailId, { decisionId, version: 2 }).expect(409);
    expect(res.body).toMatchObject({ code: 'undo_not_applicable' });
  });

  it('answers stale_version and decision_not_found', async () => {
    const reviewer = await reviewerAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const decisionId = await decideTrailAs(testApp, trailId, 'approved');
    const stale = await undoOverHttp(reviewer, trailId, { decisionId, version: 1 }).expect(409);
    expect(stale.body).toMatchObject({ code: 'stale_version' });
    const unknown = await undoOverHttp(reviewer, trailId, {
      decisionId: 'ghost',
      version: 2,
    }).expect(404);
    expect(unknown.body).toMatchObject({ code: 'decision_not_found' });
  });
});

describe('POST /admin/mentor-trails/:trailId/draft', () => {
  function convert(
    agent: StaffAgent,
    trailId: string,
    version: number,
    key: string = nextTrailKey(),
  ) {
    return agent
      .mutate('post', `/admin/mentor-trails/${trailId}/draft`)
      .set('Idempotency-Key', key)
      .send({ version });
  }

  async function approvedTrail(steps: string[] = ['Fundamentos', 'Persistência']) {
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id, { steps });
    const decisionId = await decideTrailAs(testApp, trailId, 'approved');
    return { trailId, decisionId };
  }

  it('creates the draft once, renaming only the stage titles of the current revision', async () => {
    const founder = await founderAgent(testApp);
    const { trailId } = await approvedTrail();
    const res = await convert(founder, trailId, 2).expect(200);
    const draft = catalogDraftViewSchema.parse(res.body);
    expect(draft).toMatchObject({
      careerId: 'eixo-prova',
      sourceMentorTrailId: trailId,
      basedOnRevisionId: initialRevisionId('eixo-prova'),
    });
    const content = draft.content as {
      stages: { title: string; tasks: { questions: unknown[] }[] }[];
    };
    expect(content.stages.map((stage) => stage.title)).toEqual(['Fundamentos', 'Persistência']);
    expect(content.stages[0]?.tasks.map((task) => task.questions.length)).toEqual([3, 3]);
    const again = await convert(founder, trailId, 2).expect(409);
    expect(again.body).toMatchObject({
      code: 'already_converted',
      details: { draftId: draft.id },
    });
    const detail = mentorTrailDetailSchema.parse(
      (await founder.agent.get(`/admin/mentor-trails/${trailId}`).expect(200)).body,
    );
    expect(detail).toMatchObject({ draftId: draft.id, undo: null });
  });

  it('adds only empty stages for extra steps', async () => {
    const founder = await founderAgent(testApp);
    const { trailId } = await approvedTrail(['A', 'B', 'C']);
    const draft = catalogDraftViewSchema.parse(
      (await convert(founder, trailId, 2).expect(200)).body,
    );
    const stages = (draft.content as { stages: { title: string; tasks: unknown[] }[] }).stages;
    expect(stages.map((stage) => stage.title)).toEqual(['A', 'B', 'C']);
    expect(stages[2]?.tasks).toEqual([]);
    expect(draft.issues.length).toBeGreaterThan(0);
  });

  it('blocks the undo after the conversion', async () => {
    const founder = await founderAgent(testApp);
    const { trailId, decisionId } = await approvedTrail();
    await convert(founder, trailId, 2).expect(200);
    const res = await founder
      .mutate('post', `/admin/mentor-trails/${trailId}/decision/undo`)
      .set('Idempotency-Key', nextTrailKey())
      .send({ decisionId, version: 2 })
      .expect(409);
    expect(res.body).toMatchObject({ code: 'undo_not_applicable' });
  });

  it('refuses a proposal that is not approved, a reviewer and unknown trails', async () => {
    const founder = await founderAgent(testApp);
    const mentor = await verifiedMentor(testApp);
    const trailId = await submitTrailAs(testApp, mentor.id);
    const review = await convert(founder, trailId, 1).expect(409);
    expect(review.body).toMatchObject({ code: 'trail_not_approved' });
    await convert(await reviewerAgent(testApp), trailId, 1).expect(403);
    const ghost = await convert(founder, 'ghost', 1).expect(404);
    expect(ghost.body).toMatchObject({ code: 'trail_not_found' });
  });
});
