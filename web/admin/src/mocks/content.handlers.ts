import { http, HttpResponse } from 'msw';
import { record } from './control-fixtures/team-fixture';
import { z } from 'zod';
import { createMentorsFixture } from './content-fixtures/mentors.fixture';
import { createProposalsFixture } from './content-fixtures/proposals.fixture';
import { coded, mockGate, scenarioOf, readPreviewSession } from './access';
export const mentors = createMentorsFixture();
export const proposals = createProposalsFixture();
const previousMentors = new Map<string, (typeof mentors)[number]>();
const staleVersion = (item: (typeof mentors)[number]) =>
  coded(409, 'stale_version', 'Pedido alterado por outra pessoa', {
    currentVersion: item.version,
    status: item.status,
  });
const previousProposals = new Map<string, (typeof proposals)[number]>();
const staleProposal = (item: (typeof proposals)[number]) =>
  coded(409, 'stale_version', 'Proposta alterada por outra pessoa', {
    currentVersion: item.version,
    status: item.status,
  });
const checklistSchema = z.object({
  linkedinMatches: z.boolean(),
  roleConfirmed: z.boolean(),
  motivationAdequate: z.boolean(),
});
const mentorDecisionSchema = z.discriminatedUnion('decision', [
  z.object({
    decision: z.literal('verified'),
    checklist: checklistSchema,
    reason: z.string().min(8).max(500).optional(),
    version: z.number(),
  }),
  z.object({
    decision: z.literal('refused'),
    reason: z.string().min(8).max(500),
    checklist: checklistSchema.optional(),
    version: z.number(),
  }),
]);
const mentorUndoSchema = z.object({ decisionId: z.string(), version: z.number() });
const undoWindowMs = 10 * 60 * 1000;
const proposalDecisionSchema = z.object({
  decision: z.enum(['approved', 'adjust', 'refused']),
  message: z.string().min(8).max(1000).optional(),
  version: z.number(),
});
const proposalUndoSchema = z.object({ decisionId: z.string(), version: z.number() });
const conflict = (request: Request, version: number, actual: number) =>
  scenarioOf(request) === 'conflict' || version !== actual;
export const contentHandlers = [
  http.get('/__admin/mentorships', ({ request }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    if (scenarioOf(request) === 'empty') return HttpResponse.json({ items: [], nextCursor: null });
    const params = new URL(request.url).searchParams;
    const status = params.get('status');
    const q = params.get('q')?.toLowerCase();
    const limit = Number(params.get('limit') ?? 20);
    const offset = Number(params.get('cursor') ?? 0);
    const filtered = mentors.filter(
      (item) =>
        (!status || item.status === status) &&
        (!q || item.name.toLowerCase().includes(q) || item.email.toLowerCase().includes(q)),
    );
    const items = filtered.slice(offset, offset + limit).map((item) => ({
      userId: item.userId,
      name: item.name,
      email: item.email,
      jobTitle: item.jobTitle,
      status: item.status,
      submittedAt: item.submittedAt,
      dueAt: item.dueAt,
      decidedAt: item.decidedAt,
      version: item.version,
    }));
    return HttpResponse.json({
      items,
      nextCursor: offset + limit < filtered.length ? String(offset + limit) : null,
    });
  }),
  http.get('/__admin/mentorships/:userId', ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = mentors.find((mentor) => mentor.userId === params['userId']);
    return item
      ? HttpResponse.json(item)
      : coded(404, 'mentorship_not_found', 'Pedido não encontrado');
  }),
  http.post('/__admin/mentorships/:userId/decision', async ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = mentors.find((mentor) => mentor.userId === params['userId']);
    if (!item) return coded(404, 'mentorship_not_found', 'Pedido não encontrado');
    const input = mentorDecisionSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Decisão inválida');
    const value = input.data;
    if (conflict(request, value.version, item.version)) return staleVersion(item);
    if (item.status !== 'pending') return coded(409, 'not_pending', 'Pedido já decidido');
    if (
      value.decision === 'verified' &&
      (!value.checklist.linkedinMatches || !value.checklist.roleConfirmed)
    )
      return coded(422, 'invalid_body', 'Conferência obrigatória pendente');
    previousMentors.set(item.userId, structuredClone(item));
    const now = new Date();
    const entry = {
      id: crypto.randomUUID(),
      decision: value.decision,
      reason: value.reason ?? null,
      checklist: value.checklist ?? null,
      actor: { id: 'preview', name: readPreviewSession()?.name ?? null },
      decidedAt: now.toISOString(),
    };
    Object.assign(item, {
      status: value.decision,
      dueAt: null,
      decidedAt: entry.decidedAt,
      version: item.version + 1,
      decisions: [entry, ...item.decisions],
      undo: { decisionId: entry.id, until: new Date(now.getTime() + undoWindowMs).toISOString() },
      retryAvailableAt:
        value.decision === 'refused' ? new Date(now.getTime() + 7 * 86400000).toISOString() : null,
    });
    record(
      value.decision === 'verified' ? 'Selo Verificado concedido' : 'Pedido de mentor recusado',
      item.name,
      readPreviewSession()?.name,
      value.reason ?? 'Conferências concluídas',
      'mentorship',
    );
    return HttpResponse.json(item);
  }),
  http.post('/__admin/mentorships/:userId/decision/undo', async ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = mentors.find((mentor) => mentor.userId === params['userId']);
    if (!item) return coded(404, 'mentorship_not_found', 'Pedido não encontrado');
    const input = mentorUndoSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Desfazer inválido');
    if (conflict(request, input.data.version, item.version)) return staleVersion(item);
    const previous = previousMentors.get(item.userId);
    if (item.undo?.decisionId !== input.data.decisionId || !previous)
      return coded(404, 'decision_not_found', 'Decisão não encontrada');
    if (Date.parse(item.undo.until) < Date.now())
      return coded(409, 'undo_expired', 'Prazo para desfazer encerrado');
    const entry = {
      id: crypto.randomUUID(),
      decision: 'undo' as const,
      reason: null,
      checklist: null,
      actor: { id: 'preview', name: readPreviewSession()?.name ?? null },
      decidedAt: new Date().toISOString(),
    };
    Object.assign(item, previous, {
      version: item.version + 1,
      decisions: [entry, ...item.decisions],
      undo: null,
    });
    previousMentors.delete(item.userId);
    record(
      'Decisão de mentor desfeita',
      item.name,
      readPreviewSession()?.name,
      'Solicitação reaberta',
      'mentorship',
    );
    return HttpResponse.json(item);
  }),
  http.get('/__admin/mentor-trails', ({ request }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    if (scenarioOf(request) === 'empty') return HttpResponse.json({ items: [], nextCursor: null });
    const params = new URL(request.url).searchParams;
    const status = params.get('status');
    const limit = Number(params.get('limit') ?? 20);
    const offset = Number(params.get('cursor') ?? 0);
    const filtered = proposals.filter((item) => !status || item.status === status);
    const items = filtered.slice(offset, offset + limit).map((item) => ({
      id: item.id,
      name: item.name,
      status: item.status,
      mentor: item.mentor,
      career: item.career,
      submittedAt: item.submittedAt,
      decidedAt: item.decidedAt,
      version: item.version,
    }));
    return HttpResponse.json({
      items,
      nextCursor: offset + limit < filtered.length ? String(offset + limit) : null,
    });
  }),
  http.get('/__admin/mentor-trails/:trailId', ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = proposals.find((proposal) => proposal.id === params['trailId']);
    return item
      ? HttpResponse.json(item)
      : coded(404, 'trail_not_found', 'Proposta não encontrada');
  }),
  http.post('/__admin/mentor-trails/:trailId/decision', async ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = proposals.find((proposal) => proposal.id === params['trailId']);
    if (!item) return coded(404, 'trail_not_found', 'Proposta não encontrada');
    const input = proposalDecisionSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Decisão inválida');
    const value = input.data;
    if (conflict(request, value.version, item.version)) return staleProposal(item);
    if (item.status !== 'review') return coded(409, 'not_in_review', 'Proposta já decidida');
    if (value.decision !== 'approved' && !value.message)
      return coded(422, 'invalid_body', 'Recado obrigatório');
    previousProposals.set(item.id, structuredClone(item));
    const now = new Date();
    const entry = {
      id: crypto.randomUUID(),
      decision: value.decision,
      message: value.message ?? null,
      actor: { id: 'preview', name: readPreviewSession()?.name ?? null },
      decidedAt: now.toISOString(),
    };
    Object.assign(item, {
      status: value.decision,
      decidedAt: entry.decidedAt,
      version: item.version + 1,
      decisions: [entry, ...item.decisions],
      undo: { decisionId: entry.id, until: new Date(now.getTime() + undoWindowMs).toISOString() },
    });
    record(
      value.decision === 'approved'
        ? 'Proposta de trilha aprovada'
        : value.decision === 'adjust'
          ? 'Ajustes pedidos em proposta'
          : 'Proposta de trilha recusada',
      item.name,
      readPreviewSession()?.name,
      value.message ?? 'Conferência concluída',
      'mentor-trail',
    );
    return HttpResponse.json(item);
  }),
  http.post('/__admin/mentor-trails/:trailId/decision/undo', async ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = proposals.find((proposal) => proposal.id === params['trailId']);
    if (!item) return coded(404, 'trail_not_found', 'Proposta não encontrada');
    const input = proposalUndoSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Desfazer inválido');
    if (conflict(request, input.data.version, item.version)) return staleProposal(item);
    const previous = previousProposals.get(item.id);
    if (item.undo?.decisionId !== input.data.decisionId || !previous || item.draftId)
      return coded(409, 'undo_not_applicable', 'Não é possível desfazer');
    if (Date.parse(item.undo.until) < Date.now())
      return coded(409, 'undo_expired', 'Prazo para desfazer encerrado');
    Object.assign(item, previous, { version: item.version + 1, undo: null });
    previousProposals.delete(item.id);
    record(
      'Decisão de proposta desfeita',
      item.name,
      readPreviewSession()?.name,
      'Proposta reaberta',
      'mentor-trail',
    );
    return HttpResponse.json(item);
  }),
];
