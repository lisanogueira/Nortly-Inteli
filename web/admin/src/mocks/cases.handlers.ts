import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { record } from './control-fixtures/team-fixture';
import { coded, mockGate, readPreviewSession, scenarioOf } from './access';
import { allowedActionsOf, type MockCase } from './operations-fixtures/case-fixtures';
import {
  applySuspension,
  cases,
  liftSuspension,
  users,
} from './operations-fixtures/operations-store';

const undoWindowMs = 10 * 60 * 1000;
const targets = ['post', 'reply', 'room', 'member', 'recommendation'];
const reason = z.string().min(8).max(500);
const decisionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('ignore'), reason, version: z.number() }),
  z.object({ action: z.literal('remove'), reason, version: z.number() }),
  z.object({
    action: z.literal('suspend'),
    reason,
    removeContent: z.boolean(),
    version: z.number(),
  }),
]);
const undoSchema = z.object({ decisionId: z.string(), version: z.number() });
const unavailableTarget = {
  available: false,
  excerpt: null,
  createdAt: null,
  author: null,
  context: null,
};

const actorName = () => readPreviewSession()?.name ?? 'Fundador(a)';

function listItemOf(item: MockCase) {
  const { id, targetType, status, resolution, reportCount, topReason, openedAt, dueAt, version } =
    item;
  return { id, targetType, status, resolution, reportCount, topReason, openedAt, dueAt, version };
}

function detailOf(item: MockCase) {
  return {
    ...listItemOf(item),
    reasons: item.reasons,
    target: item.target,
    authorHistory: item.authorHistory,
    decisions: item.decisions,
    undo: item.undo,
    allowedActions: allowedActionsOf(item),
  };
}

function stale(item: MockCase) {
  return coded(409, 'stale_version', 'Denúncia alterada por outra pessoa', {
    currentVersion: item.version,
    status: item.status,
  });
}

function entryOf(action: string, text: string) {
  return {
    id: crypto.randomUUID(),
    action,
    reason: text,
    actor: { id: 'preview', name: actorName() },
    decidedAt: new Date().toISOString(),
  };
}

function find(params: Record<string, string | readonly string[] | undefined>) {
  return cases.find((item) => item.id === params['caseId']);
}

export const casesHandlers = [
  http.get('/__admin/cases', ({ request }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    if (scenarioOf(request) === 'empty') return HttpResponse.json({ items: [], nextCursor: null });
    const params = new URL(request.url).searchParams;
    const status = params.get('status');
    const targetType = params.get('targetType');
    if (
      (status && status !== 'open' && status !== 'resolved') ||
      (targetType && !targets.includes(targetType))
    )
      return coded(422, 'invalid_query', 'Consulta inválida');
    const overdue = params.get('overdue') === 'true';
    const limit = Number(params.get('limit') ?? 20);
    const offset = Number(params.get('cursor') ?? 0);
    const filtered = cases
      .filter(
        (item) =>
          (!status || item.status === status) &&
          (!targetType || item.targetType === targetType) &&
          (!overdue || (item.status === 'open' && Date.parse(item.dueAt) < Date.now())),
      )
      .sort((left, right) => Date.parse(left.dueAt) - Date.parse(right.dueAt));
    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit).map(listItemOf),
      nextCursor: offset + limit < filtered.length ? String(offset + limit) : null,
    });
  }),
  http.get('/__admin/cases/:caseId', ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = find(params);
    return item
      ? HttpResponse.json(detailOf(item))
      : coded(404, 'case_not_found', 'Denúncia não encontrada');
  }),
  http.post('/__admin/cases/:caseId/decision', async ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = find(params);
    if (!item) return coded(404, 'case_not_found', 'Denúncia não encontrada');
    const input = decisionSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Decisão inválida');
    const body = input.data;
    if (scenarioOf(request) === 'conflict' || body.version !== item.version) return stale(item);
    if (item.status !== 'open') return coded(409, 'case_resolved', 'Denúncia já resolvida');
    if (!allowedActionsOf(item).includes(body.action))
      return coded(422, 'action_not_allowed', 'Ação não vale para este caso');
    const author = users.find((user) => user.id === item.authorId);
    item.snapshot = { target: structuredClone(item.target), authorVersion: 0 };
    if (body.action === 'remove' || (body.action === 'suspend' && body.removeContent))
      item.target = structuredClone(unavailableTarget);
    if (body.action === 'suspend' && author) {
      applySuspension(author, body.reason, 7);
      item.snapshot.authorVersion = author.version;
    }
    const entry = entryOf(body.action, body.reason);
    item.status = 'resolved';
    item.resolution =
      body.action === 'ignore' ? 'ignored' : body.action === 'remove' ? 'removed' : 'suspended';
    item.version += 1;
    item.decisions.unshift(entry);
    item.undo = {
      decisionId: entry.id,
      until: new Date(Date.now() + undoWindowMs).toISOString(),
    };
    record(
      body.action === 'ignore'
        ? 'Denúncia arquivada'
        : body.action === 'remove'
          ? 'Conteúdo removido'
          : 'Conta suspensa por denúncia',
      item.id,
      actorName(),
      body.reason,
      'case',
    );
    return HttpResponse.json(detailOf(item));
  }),
  http.post('/__admin/cases/:caseId/decision/undo', async ({ request, params }) => {
    const denied = mockGate(request);
    if (denied) return denied;
    const item = find(params);
    if (!item) return coded(404, 'case_not_found', 'Denúncia não encontrada');
    const input = undoSchema.safeParse(await request.json());
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    if (scenarioOf(request) === 'conflict' || input.data.version !== item.version)
      return stale(item);
    if (item.undo?.decisionId !== input.data.decisionId || !item.snapshot)
      return coded(409, 'undo_not_applicable', 'Nada para desfazer');
    if (Date.parse(item.undo.until) < Date.now())
      return coded(409, 'undo_expired', 'Prazo para desfazer encerrado');
    const author = users.find((user) => user.id === item.authorId);
    if (item.resolution === 'suspended' && author) {
      if (author.version !== item.snapshot.authorVersion)
        return coded(409, 'undo_not_applicable', 'A conta mudou depois da decisão');
      liftSuspension(author);
    }
    item.target = item.snapshot.target;
    item.snapshot = null;
    item.status = 'open';
    item.resolution = null;
    item.version += 1;
    item.undo = null;
    item.decisions.unshift(entryOf('undo', 'Decisão desfeita dentro da janela de 10 minutos.'));
    record('Decisão de denúncia desfeita', item.id, actorName(), 'Desfeita no preview', 'case');
    return HttpResponse.json(detailOf(item));
  }),
];
