import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { draftDocumentSchema, publishIssues } from '@admin/features/trails';
import { record } from './control-fixtures/team-fixture';
import {
  createCatalogFixture,
  emptyDocument,
  type MockCareer,
  type MockDraft,
  type MockRevision,
} from './content-fixtures/catalog.fixture';
import { proposals } from './content.handlers';
import { coded, mockGate, readPreviewSession, recentMfaGate, scenarioOf } from './access';

const catalog = createCatalogFixture();
const staleVersion = (version: number, status: string) =>
  coded(409, 'stale_version', 'Alterado por outra pessoa', { currentVersion: version, status });

const createCareerSchema = z.object({ name: z.string().trim().min(2).max(80) });
const createDraftSchema = z.object({ fromRevisionId: z.string().optional() });
const saveSchema = z.object({ content: draftDocumentSchema, version: z.number() });
const publishSchema = z.object({ version: z.number(), note: z.string().max(500).optional() });
const unpublishSchema = z.object({ reason: z.string().trim().min(8).max(500) });
const convertSchema = z.object({ version: z.number() });

const actorName = () => readPreviewSession()?.name ?? 'Fundador(a)';
const actor = () => ({ id: 'preview', name: actorName() });

function revisionsOf(careerId: string) {
  return catalog.revisions
    .filter((revision) => revision.careerId === careerId)
    .sort((first, second) => second.number - first.number);
}

function openDraftsOf(careerId: string) {
  return catalog.drafts.filter((draft) => draft.careerId === careerId && draft.open);
}

function careerItem(career: MockCareer) {
  const current = catalog.revisions.find((revision) => revision.id === career.currentRevisionId);
  return {
    id: career.id,
    name: career.name,
    published: career.published,
    position: career.position,
    currentRevision: current
      ? { id: current.id, number: current.number, publishedAt: current.publishedAt }
      : null,
    enrolledCount: revisionsOf(career.id).reduce((sum, revision) => sum + revision.enrolled, 0),
    openDrafts: openDraftsOf(career.id).length,
  };
}

function revisionItem(revision: MockRevision) {
  return {
    id: revision.id,
    number: revision.number,
    status: revision.status,
    publishedAt: revision.publishedAt,
    publishedBy: revision.publishedBy,
    enrolledCount: revision.enrolled,
  };
}

function draftView(draft: MockDraft) {
  return {
    id: draft.id,
    careerId: draft.careerId,
    basedOnRevisionId: draft.basedOnRevisionId,
    sourceMentorTrailId: draft.sourceMentorTrailId,
    content: draft.content,
    version: draft.version,
    updatedAt: draft.updatedAt,
    updatedBy: draft.updatedBy,
    issues: publishIssues(draft.content, revisionsOf(draft.careerId).length > 0),
  };
}

function newDraft(career: MockCareer, fromRevisionId: string | null, sourceTrail: string | null) {
  const base = catalog.revisions.find(
    (revision) => revision.id === (fromRevisionId ?? career.currentRevisionId),
  );
  const draft: MockDraft = {
    id: crypto.randomUUID(),
    careerId: career.id,
    basedOnRevisionId: base?.id ?? null,
    sourceMentorTrailId: sourceTrail,
    content: structuredClone(base?.content ?? emptyDocument()),
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: actor(),
    open: true,
  };
  catalog.drafts.unshift(draft);
  return draft;
}

const stale = (draft: MockDraft, request: Request, sent: number) =>
  scenarioOf(request) === 'conflict' || sent !== draft.version;

export const catalogHandlers = [
  http.get('/__admin/catalog/careers', ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    if (scenarioOf(request) === 'empty') return HttpResponse.json([]);
    return HttpResponse.json(
      [...catalog.careers].sort((a, b) => a.position - b.position).map(careerItem),
    );
  }),
  http.post('/__admin/catalog/careers', async ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const input = createCareerSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Nome inválido');
    const career: MockCareer = {
      id: crypto.randomUUID(),
      name: input.data.name,
      published: false,
      position: Math.max(0, ...catalog.careers.map((item) => item.position)) + 1,
      currentRevisionId: null,
    };
    catalog.careers.push(career);
    newDraft(career, null, null);
    record('Carreira criada', career.name, actorName(), 'Carreira fora do catálogo', 'career');
    return HttpResponse.json(careerItem(career), { status: 201 });
  }),
  http.get('/__admin/catalog/careers/:careerId', ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const career = catalog.careers.find((item) => item.id === params['careerId']);
    if (!career) return coded(404, 'career_not_found', 'Carreira não encontrada');
    return HttpResponse.json({
      ...careerItem(career),
      revisions: revisionsOf(career.id).map(revisionItem),
      drafts: openDraftsOf(career.id).map(draftView),
    });
  }),
  http.post('/__admin/catalog/careers/:careerId/drafts', async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const career = catalog.careers.find((item) => item.id === params['careerId']);
    if (!career) return coded(404, 'career_not_found', 'Carreira não encontrada');
    const input = createDraftSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    const from = input.data.fromRevisionId;
    if (from && !catalog.revisions.some((item) => item.id === from && item.careerId === career.id))
      return coded(404, 'revision_not_found', 'Revisão não encontrada');
    const draft = newDraft(career, from ?? null, null);
    record('Rascunho criado', career.name, actorName(), 'Nada mudou para as pessoas', 'career');
    return HttpResponse.json(draftView(draft), { status: 201 });
  }),
  http.get('/__admin/catalog/drafts/:draftId', ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const draft = catalog.drafts.find((item) => item.id === params['draftId'] && item.open);
    return draft
      ? HttpResponse.json(draftView(draft))
      : coded(404, 'draft_not_found', 'Rascunho não encontrado');
  }),
  http.put('/__admin/catalog/drafts/:draftId', async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const draft = catalog.drafts.find((item) => item.id === params['draftId'] && item.open);
    if (!draft) return coded(404, 'draft_not_found', 'Rascunho não encontrado');
    const input = saveSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Documento inválido');
    if (stale(draft, request, input.data.version)) return staleVersion(draft.version, 'open');
    Object.assign(draft, {
      content: input.data.content,
      version: draft.version + 1,
      updatedAt: new Date().toISOString(),
      updatedBy: actor(),
    });
    return HttpResponse.json(draftView(draft));
  }),
  http.delete('/__admin/catalog/drafts/:draftId', ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const draft = catalog.drafts.find((item) => item.id === params['draftId'] && item.open);
    if (!draft) return coded(404, 'draft_not_found', 'Rascunho não encontrado');
    const version = Number(new URL(request.url).searchParams.get('version'));
    if (stale(draft, request, version)) return staleVersion(draft.version, 'open');
    draft.open = false;
    record('Rascunho descartado', draft.careerId, actorName(), 'Descarte lógico', 'career');
    return HttpResponse.json({ ok: true });
  }),
  http.get('/__admin/catalog/drafts/:draftId/preview', ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const draft = catalog.drafts.find((item) => item.id === params['draftId'] && item.open);
    if (!draft) return coded(404, 'draft_not_found', 'Rascunho não encontrado');
    return HttpResponse.json({
      summary: draft.content.summary,
      dayToDay: draft.content.dayToDay,
      stages: draft.content.stages.map((stage, stageIndex) => ({
        number: stageIndex + 1,
        title: stage.title,
        description: stage.description,
        tasks: stage.tasks.map((task, taskIndex) => ({
          number: taskIndex + 1,
          title: task.title,
          xp: task.xp,
          reading: task.reading,
          questions: task.questions.map((question) => ({
            prompt: question.prompt,
            explanation: question.explanation,
            options: question.options.map((option) => ({ label: option.label })),
          })),
        })),
      })),
    });
  }),
  http.post('/__admin/catalog/drafts/:draftId/publish', async ({ request, params }) => {
    const denied = mockGate(request, true) ?? recentMfaGate();
    if (denied) return denied;
    const draft = catalog.drafts.find((item) => item.id === params['draftId'] && item.open);
    if (!draft) return coded(404, 'draft_not_found', 'Rascunho não encontrado');
    const input = publishSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    if (stale(draft, request, input.data.version)) return staleVersion(draft.version, 'open');
    const issues = publishIssues(draft.content, revisionsOf(draft.careerId).length > 0);
    if (issues.length > 0)
      return coded(422, 'draft_not_publishable', 'Rascunho com pendências', { issues });
    const career = catalog.careers.find((item) => item.id === draft.careerId);
    if (!career) return coded(404, 'career_not_found', 'Carreira não encontrada');
    const previous = revisionsOf(career.id);
    previous.forEach((item) => {
      item.status = 'superseded';
    });
    const revision: MockRevision = {
      id: `${career.id}-${(previous[0]?.number ?? 0) + 1}`,
      careerId: career.id,
      number: (previous[0]?.number ?? 0) + 1,
      status: 'published',
      publishedAt: new Date().toISOString(),
      publishedBy: actor(),
      enrolled: 0,
      content: structuredClone(draft.content),
    };
    catalog.revisions.push(revision);
    career.currentRevisionId = revision.id;
    career.published = true;
    draft.open = false;
    record(
      'Revisão publicada',
      `${career.name} r${revision.number}`,
      actorName(),
      input.data.note ?? 'Sem nota',
      'career',
    );
    return HttpResponse.json({ career: careerItem(career), revision: revisionItem(revision) });
  }),
  http.post('/__admin/catalog/careers/:careerId/unpublish', async ({ request, params }) => {
    const denied = mockGate(request, true) ?? recentMfaGate();
    if (denied) return denied;
    const career = catalog.careers.find((item) => item.id === params['careerId']);
    if (!career) return coded(404, 'career_not_found', 'Carreira não encontrada');
    const input = unpublishSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Motivo inválido');
    career.published = false;
    record('Carreira despublicada', career.name, actorName(), input.data.reason, 'career');
    return HttpResponse.json(careerItem(career));
  }),
  http.post('/__admin/catalog/careers/:careerId/republish', ({ request, params }) => {
    const denied = mockGate(request, true) ?? recentMfaGate();
    if (denied) return denied;
    const career = catalog.careers.find((item) => item.id === params['careerId']);
    if (!career) return coded(404, 'career_not_found', 'Carreira não encontrada');
    if (!career.currentRevisionId)
      return coded(409, 'no_current_revision', 'Carreira sem revisão vigente');
    career.published = true;
    record('Carreira republicada', career.name, actorName(), 'Revisão vigente', 'career');
    return HttpResponse.json(careerItem(career));
  }),
  http.post('/__admin/mentor-trails/:trailId/draft', async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const proposal = proposals.find((item) => item.id === params['trailId']);
    if (!proposal) return coded(404, 'trail_not_found', 'Proposta não encontrada');
    const input = convertSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    if (proposal.draftId)
      return coded(409, 'already_converted', 'Proposta já convertida', {
        draftId: proposal.draftId,
      });
    if (scenarioOf(request) === 'conflict' || input.data.version !== proposal.version)
      return staleVersion(proposal.version, proposal.status);
    if (proposal.status !== 'approved')
      return coded(409, 'not_in_review', 'Só propostas aprovadas viram rascunho');
    const career = catalog.careers.find((item) => item.id === proposal.career.id);
    if (!career) return coded(404, 'career_not_found', 'Carreira não encontrada');
    const draft = newDraft(career, null, proposal.id);
    draft.content.stages = proposal.steps.map((title) => ({
      title,
      description: '',
      tasks: [],
      materials: [],
      certifications: [],
      recommendation: null,
    }));
    proposal.draftId = draft.id;
    proposal.undo = null;
    record(
      'Proposta convertida em rascunho',
      proposal.name,
      actorName(),
      'Rascunho do catálogo',
      'mentor-trail',
    );
    return HttpResponse.json(draftView(draft), { status: 201 });
  }),
];
