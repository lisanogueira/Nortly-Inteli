import { http, HttpResponse } from 'msw';
import type { ZodType } from 'zod';
import {
  inviteBodySchema,
  inviteLifetimeMs,
  invites,
  members,
  reasonBodySchema,
  record,
  roleBodySchema,
  type MockInvite,
  type MockMember,
} from './control-fixtures/team-fixture';
import { coded, mockGate, readPreviewSession, recentMfaGate, scenarioOf } from './access';

const invalid = () => coded(422, 'invalid_body', 'Pedido inválido');
const actorName = () => readPreviewSession()?.name ?? 'Fundador(a)';
const actorId = () => members.find((item) => item.email === readPreviewSession()?.email)?.id;

function publicInvite(invite: MockInvite) {
  const { id, email, role, status, expiresAt, delivery } = invite;
  return { id, email, role, status, expiresAt, delivery };
}

async function parsed<T>(request: Request, schema: ZodType<T>) {
  const result = schema.safeParse(await request.json());
  return result.success ? result.data : null;
}

function activeFounders() {
  return members.filter((item) => item.role === 'founder' && item.status === 'active');
}

function memberGuard(request: Request, member: MockMember, version: number, selfCode: string) {
  if (member.id === actorId())
    return coded(422, selfCode, 'Não é possível alterar o próprio acesso');
  if (version !== member.version || scenarioOf(request) === 'conflict')
    return coded(409, 'stale_version', 'Membro alterado por outra pessoa', {
      currentVersion: member.version,
      status: member.status,
    });
  return null;
}

function memberRoute(
  method: 'put' | 'post',
  route: string,
  run: (member: MockMember, request: Request) => Promise<Response>,
) {
  return http[method](`/__admin/team/members/:memberId/${route}`, async ({ request, params }) => {
    const denied = mockGate(request, true) ?? recentMfaGate();
    if (denied) return denied;
    const member = members.find((item) => item.id === params['memberId']);
    if (!member) return coded(404, 'member_not_found', 'Membro não encontrado');
    return run(member, request);
  });
}

function inviteRoute(route: string, run: (invite: MockInvite) => Response) {
  return http.post(`/__admin/team/invites/:inviteId/${route}`, ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const invite = invites.find((item) => item.id === params['inviteId']);
    if (!invite) return coded(404, 'invite_not_found', 'Convite não encontrado');
    return run(invite);
  });
}

export const teamHandlers = [
  http.get('/__admin/team', ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    return HttpResponse.json(
      scenarioOf(request) === 'empty'
        ? { members: [], invites: [] }
        : { members, invites: invites.map(publicInvite) },
    );
  }),
  http.post('/__admin/team/invites', async ({ request }) => {
    const denied = mockGate(request, true) ?? recentMfaGate();
    if (denied) return denied;
    const body = await parsed(request, inviteBodySchema);
    if (!body) return invalid();
    const email = body.email.toLowerCase();
    if (members.some((item) => item.email === email && item.status === 'active'))
      return coded(409, 'member_exists', 'Este e-mail já tem acesso');
    if (invites.some((item) => item.email === email && item.status === 'pending'))
      return coded(409, 'invite_pending', 'Já existe convite pendente');
    const invite: MockInvite = {
      id: crypto.randomUUID(),
      email,
      role: body.role,
      status: 'pending',
      expiresAt: new Date(Date.now() + inviteLifetimeMs).toISOString(),
      delivery: 'sent',
      token: crypto.randomUUID(),
    };
    invites.unshift(invite);
    record('Convite criado', email, actorName(), undefined, 'staff_invite');
    return HttpResponse.json(publicInvite(invite));
  }),
  inviteRoute('resend', (invite) => {
    if (invite.status !== 'pending' && invite.status !== 'expired')
      return coded(409, 'invite_closed', 'Convite encerrado');
    invite.status = 'pending';
    invite.delivery = 'sent';
    invite.token = crypto.randomUUID();
    invite.expiresAt = new Date(Date.now() + inviteLifetimeMs).toISOString();
    record('Convite reenviado', invite.email, actorName(), undefined, 'staff_invite');
    return HttpResponse.json(publicInvite(invite));
  }),
  inviteRoute('revoke', (invite) => {
    if (invite.status !== 'pending') return coded(409, 'invite_closed', 'Convite encerrado');
    invite.status = 'revoked';
    record('Convite revogado', invite.email, actorName(), undefined, 'staff_invite');
    return HttpResponse.json(publicInvite(invite));
  }),
  memberRoute('put', 'role', async (member, request) => {
    const body = await parsed(request, roleBodySchema);
    if (!body) return invalid();
    const blocked = memberGuard(request, member, body.version, 'self_change');
    if (blocked) return blocked;
    if (member.role === 'founder' && body.role !== 'founder' && activeFounders().length <= 1)
      return coded(409, 'last_founder', 'Último Fundador ativo');
    member.role = body.role;
    member.version += 1;
    record('Papel alterado', member.email, actorName(), undefined, 'staff_member');
    return HttpResponse.json(member);
  }),
  memberRoute('post', 'revoke', async (member, request) => {
    const body = await parsed(request, reasonBodySchema);
    if (!body) return invalid();
    const blocked = memberGuard(request, member, body.version, 'self_change');
    if (blocked) return blocked;
    if (member.role === 'founder' && activeFounders().length <= 1)
      return coded(409, 'last_founder', 'Último Fundador ativo');
    member.status = 'revoked';
    member.version += 1;
    record('Acesso revogado', member.email, actorName(), body.reason, 'staff_member');
    return HttpResponse.json(member);
  }),
  memberRoute('post', 'mfa-reset', async (member, request) => {
    const body = await parsed(request, reasonBodySchema);
    if (!body) return invalid();
    const blocked = memberGuard(request, member, body.version, 'self_reset');
    if (blocked) return blocked;
    member.mfaEnrolled = false;
    member.version += 1;
    record('Segundo fator resetado', member.email, actorName(), body.reason, 'staff_member');
    return HttpResponse.json(member);
  }),
];
