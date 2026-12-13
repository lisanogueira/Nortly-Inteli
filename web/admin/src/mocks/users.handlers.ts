import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { record } from './control-fixtures/team-fixture';
import { coded, mockGate, readPreviewSession, recentMfaGate, scenarioOf } from './access';
import type { MockUser } from './operations-fixtures/user-fixtures';
import {
  addSanction,
  cases,
  day,
  liftActive,
  liftSuspension,
  applySuspension,
  users,
} from './operations-fixtures/operations-store';

const statuses = ['open', 'suspended', 'banned', 'closed'];
const reasonSchema = z.string().min(8).max(500);
const suspensionSchema = z.object({
  days: z.number().int().min(1).max(30),
  reason: reasonSchema,
  version: z.number(),
});
const reactivationSchema = z.object({ reason: reasonSchema, version: z.number() });
const banSchema = z.object({
  reason: reasonSchema,
  confirmation: z.literal('BANIR'),
  version: z.number(),
});
const deletionSchema = z.object({
  reason: reasonSchema,
  confirmation: z.literal('EXCLUIR'),
  version: z.number(),
});

const actorName = () => readPreviewSession()?.name ?? 'Fundador(a)';

function itemOf(user: MockUser) {
  const { id, name, email, plan, status, createdAt, version } = user;
  return { id, name, email, plan, status, createdAt, version };
}

function detailOf(user: MockUser) {
  return {
    ...user,
    cases: cases
      .filter((item) => item.authorId === user.id)
      .map((item) => ({
        id: item.id,
        targetType: item.targetType,
        resolution: item.resolution,
        openedAt: item.openedAt,
      })),
  };
}

function stale(user: MockUser) {
  return coded(409, 'stale_version', 'Conta alterada por outra pessoa', {
    currentVersion: user.version,
    status: user.status,
  });
}

function mutate(
  route: string,
  critical: boolean,
  run: (user: MockUser, body: unknown, request: Request) => Response | null,
) {
  return http.post(`/__admin/users/:userId/${route}`, async ({ request, params }) => {
    const denied = mockGate(request, true) ?? (critical ? recentMfaGate() : null);
    if (denied) return denied;
    const user = users.find((item) => item.id === params['userId']);
    if (!user) return coded(404, 'user_not_found', 'Conta não encontrada');
    return run(user, await request.json(), request) ?? coded(500, 'unexpected', 'Falha inesperada');
  });
}

function guarded(user: MockUser, version: number, request: Request) {
  if (scenarioOf(request) === 'conflict' || version !== user.version) return stale(user);
  if (user.status === 'closed') return coded(409, 'account_closed', 'Conta encerrada');
  return null;
}

export const usersHandlers = [
  http.get('/__admin/users', ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    if (scenarioOf(request) === 'empty') return HttpResponse.json({ items: [], nextCursor: null });
    const params = new URL(request.url).searchParams;
    const q = params.get('q')?.trim().toLowerCase();
    const status = params.get('status');
    if ((q !== undefined && q.length < 3) || (status && !statuses.includes(status)))
      return coded(422, 'invalid_query', 'Consulta inválida');
    const limit = Number(params.get('limit') ?? 20);
    const offset = Number(params.get('cursor') ?? 0);
    const filtered = users.filter(
      (user) =>
        (!status || user.status === status) &&
        (!q || user.name.toLowerCase().startsWith(q) || user.email.toLowerCase().startsWith(q)),
    );
    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit).map(itemOf),
      nextCursor: offset + limit < filtered.length ? String(offset + limit) : null,
    });
  }),
  http.get('/__admin/users/:userId', ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const user = users.find((item) => item.id === params['userId']);
    return user
      ? HttpResponse.json(detailOf(user))
      : coded(404, 'user_not_found', 'Conta não encontrada');
  }),
  mutate('suspension', false, (user, raw, request) => {
    const input = suspensionSchema.safeParse(raw);
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    const blocked = guarded(user, input.data.version, request);
    if (blocked) return blocked;
    if (user.status === 'banned') return coded(409, 'already_banned', 'Conta já banida');
    applySuspension(user, input.data.reason, input.data.days);
    record('Conta suspensa', user.id, actorName(), input.data.reason, 'user');
    return HttpResponse.json(detailOf(user));
  }),
  mutate('reactivation', false, (user, raw, request) => {
    const input = reactivationSchema.safeParse(raw);
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    const blocked = guarded(user, input.data.version, request);
    if (blocked) return blocked;
    if (user.status !== 'suspended') return coded(409, 'not_suspended', 'Conta não suspensa');
    liftSuspension(user);
    record('Conta reativada', user.id, actorName(), input.data.reason, 'user');
    return HttpResponse.json(detailOf(user));
  }),
  mutate('ban', true, (user, raw, request) => {
    const input = banSchema.safeParse(raw);
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    const blocked = guarded(user, input.data.version, request);
    if (blocked) return blocked;
    if (user.status === 'banned') return coded(409, 'already_banned', 'Conta já banida');
    liftActive(user);
    addSanction(user, 'ban', input.data.reason);
    user.status = 'banned';
    user.version += 1;
    record('Conta banida', user.id, actorName(), input.data.reason, 'user');
    return HttpResponse.json(detailOf(user));
  }),
  mutate('deletion', true, (user, raw, request) => {
    const input = deletionSchema.safeParse(raw);
    if (!input.success) return coded(422, 'invalid_body', 'Pedido inválido');
    const blocked = guarded(user, input.data.version, request);
    if (blocked) return blocked;
    user.status = 'closed';
    user.purgeAt = new Date(Date.now() + 30 * day).toISOString();
    user.version += 1;
    record('Conta excluída', user.id, actorName(), input.data.reason, 'user');
    return HttpResponse.json(detailOf(user));
  }),
];
