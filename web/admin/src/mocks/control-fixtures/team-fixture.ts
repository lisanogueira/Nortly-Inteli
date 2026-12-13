import { z } from 'zod';

const roleSchema = z.enum(['founder', 'reviewer']);

export const inviteBodySchema = z.object({ email: z.email(), role: roleSchema });
export const roleBodySchema = z.object({ role: roleSchema, version: z.number() });
export const reasonBodySchema = z.object({
  reason: z.string().trim().min(8).max(500),
  version: z.number(),
});

export interface MockMember {
  id: string;
  name: string;
  email: string;
  role: 'founder' | 'reviewer';
  status: 'active' | 'revoked';
  mfaEnrolled: boolean;
  lastActiveAt: string | null;
  version: number;
}

export interface MockInvite {
  id: string;
  email: string;
  role: 'founder' | 'reviewer';
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: string;
  delivery: 'pending' | 'sent' | 'failed';
  token: string;
}

export const inviteLifetimeMs = 48 * 60 * 60 * 1000;

export const members: MockMember[] = [
  {
    id: 'founder',
    name: 'Fundador(a)',
    email: 'fundador@nortly.dev',
    role: 'founder',
    status: 'active',
    mfaEnrolled: true,
    lastActiveAt: '2026-10-25T18:30:00.000Z',
    version: 1,
  },
  {
    id: 'reviewer',
    name: 'Revisor(a)',
    email: 'revisor@nortly.dev',
    role: 'reviewer',
    status: 'active',
    mfaEnrolled: true,
    lastActiveAt: '2026-10-25T09:10:00.000Z',
    version: 1,
  },
  {
    id: 'newcomer',
    name: 'Nova pessoa',
    email: 'novo@nortly.dev',
    role: 'reviewer',
    status: 'active',
    mfaEnrolled: false,
    lastActiveAt: null,
    version: 1,
  },
];

export const invites: MockInvite[] = [
  {
    id: 'invite-demo',
    email: 'novo@exemplo.com',
    role: 'reviewer',
    status: 'pending',
    expiresAt: new Date(Date.now() + inviteLifetimeMs).toISOString(),
    delivery: 'sent',
    token: 'convite-demo',
  },
  {
    id: 'invite-failed',
    email: 'falha@exemplo.com',
    role: 'founder',
    status: 'pending',
    expiresAt: new Date(Date.now() + inviteLifetimeMs).toISOString(),
    delivery: 'failed',
    token: 'convite-falha',
  },
  {
    id: 'invite-expired',
    email: 'antigo@exemplo.com',
    role: 'reviewer',
    status: 'expired',
    expiresAt: '2026-10-10T12:00:00.000Z',
    delivery: 'sent',
    token: 'convite-expirado',
  },
];

export interface MockAuditEvent {
  id: string;
  at: string;
  action: string;
  actor: { id: string; name: string; role: 'founder' | 'reviewer' } | null;
  target: { type: string; id: string; label: string | null };
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}
const founderActor = { id: 'founder', name: 'Fundador(a)', role: 'founder' as const };
const reviewerActor = { id: 'reviewer', name: 'Revisor(a)', role: 'reviewer' as const };
export const audit: MockAuditEvent[] = [
  {
    id: 'a1',
    at: '2026-10-24T12:12:00Z',
    action: 'trail.published',
    actor: founderActor,
    target: { type: 'trail', id: 'front-end', label: 'Front-end · v6' },
    reason: 'Conteúdo revisado',
    before: null,
    after: null,
  },
  {
    id: 'a2',
    at: '2026-10-23T21:40:00Z',
    action: 'community.content_removed',
    actor: reviewerActor,
    target: { type: 'community', id: 'post-1', label: 'Comunidade' },
    reason: 'Propaganda não permitida',
    before: null,
    after: null,
  },
  {
    id: 'a3',
    at: '2026-10-23T14:05:00Z',
    action: 'mentorship.decided',
    actor: founderActor,
    target: { type: 'mentorship', id: 'rafaela', label: 'Rafaela Costa' },
    reason: 'Verificações concluídas',
    before: { status: 'pending' },
    after: { status: 'verified' },
  },
];
export function record(
  action: string,
  target: string,
  actor = 'Fundador(a)',
  reason = 'Operação simulada no preview',
  targetType = 'preview',
) {
  const member = members.find((value) => value.name === actor);
  audit.unshift({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    action,
    actor: { id: member?.id ?? actor, name: actor, role: member?.role ?? 'founder' },
    target: { type: targetType, id: target, label: target },
    reason,
    before: null,
    after: null,
  });
}

export function isTeamSessionAllowed(email: string, role: 'founder' | 'reviewer') {
  const member = members.find((value) => value.email === email);
  return member?.status === 'active' && member.role === role;
}
