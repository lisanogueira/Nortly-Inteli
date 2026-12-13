import { http, HttpResponse, delay } from 'msw';
import { z } from 'zod';
import {
  coded,
  readPreviewSession,
  sessionKey,
  writePreviewSession,
  type PreviewSession,
} from './access';
import { invites, members, record } from './control-fixtures/team-fixture';
const previewCode = '123456';
const previewRecoveryCode = 'preview-recovery';
const lockoutAfter = 5;
const stepUpWindowMs = 10 * 60 * 1000;
const otpauthUri = 'otpauth://totp/Nortly:preview?secret=JBSWY3DPEHPK3PXP&issuer=Nortly';
const codeBody = z.object({ code: z.string() });
const inviteBody = z.object({ token: z.string().min(1) });
const emailMismatchToken = 'convite-email';
const googleBody = z.object({ role: z.enum(['founder', 'reviewer', 'newcomer']) });
function toContract(session: PreviewSession) {
  const stage = session.mfa ? 'active' : session.enrolled ? 'mfa_challenge' : 'mfa_enrollment';
  const member = members.find((value) => value.email === session.email);
  return {
    stage,
    member: {
      id: member?.id ?? session.email,
      name: session.name,
      email: session.email,
      role: stage === 'active' ? session.role : null,
    },
    capabilities: [],
    csrfToken: 'preview',
    idleExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    absoluteExpiresAt: new Date(session.expiresAt).toISOString(),
    recentMfaUntil:
      session.recentMfaUntil > Date.now() ? new Date(session.recentMfaUntil).toISOString() : null,
  };
}
function recoveryCodes() {
  return Array.from({ length: 10 }, (_, index) => `PREVIEW-${String(index + 1).padStart(4, '0')}`);
}
const unauthenticated = () => coded(401, 'admin_session_expired', 'Sessão expirada');
export const authHandlers = [
  http.post('/__admin/preview/google', async ({ request }) => {
    await delay(200);
    const parsed = googleBody.safeParse(await request.json());
    if (!parsed.success) return coded(422, 'invalid_body', 'Papel inválido');
    const email = {
      founder: 'fundador@nortly.dev',
      reviewer: 'revisor@nortly.dev',
      newcomer: 'novo@nortly.dev',
    }[parsed.data.role];
    const member = members.find((value) => value.email === email);
    if (!member) return coded(403, 'access_denied', 'Acesso negado');
    const session: PreviewSession = {
      name: member.name,
      email: member.email,
      role: member.role,
      mfa: false,
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
      enrolled: member.mfaEnrolled,
      recentMfaUntil: 0,
      failures: 0,
    };
    writePreviewSession(session);
    sessionStorage.removeItem('nortly-admin-scenario');
    return HttpResponse.json(toContract(session));
  }),
  http.post('/__admin/preview/invite', async ({ request }) => {
    await delay(200);
    const parsed = inviteBody.safeParse(await request.json());
    if (!parsed.success) return coded(422, 'invalid_body', 'Pedido inválido');
    if (parsed.data.token === emailMismatchToken)
      return coded(422, 'convite_email', 'E-mail diferente do convite');
    const invite = invites.find((item) => item.token === parsed.data.token);
    const open = invite?.status === 'pending' && Date.parse(invite.expiresAt) > Date.now();
    if (!invite || !open) return coded(422, 'convite_invalido', 'Convite inválido');
    const member = {
      id: crypto.randomUUID(),
      name: invite.email.split('@')[0] ?? invite.email,
      email: invite.email,
      role: invite.role,
      status: 'active' as const,
      mfaEnrolled: false,
      lastActiveAt: null,
      version: 1,
    };
    members.push(member);
    invite.status = 'accepted';
    record('Convite aceito', invite.email, member.name, undefined, 'staff_invite');
    const session: PreviewSession = {
      name: member.name,
      email: member.email,
      role: member.role,
      mfa: false,
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
      enrolled: false,
      recentMfaUntil: 0,
      failures: 0,
    };
    writePreviewSession(session);
    return HttpResponse.json(toContract(session));
  }),
  http.get('/__admin/auth/session', () => {
    const session = readPreviewSession();
    return session ? HttpResponse.json(toContract(session)) : unauthenticated();
  }),
  http.post('/__admin/auth/mfa/enrollment', () => {
    const session = readPreviewSession();
    if (!session) return unauthenticated();
    if (session.mfa || session.enrolled)
      return coded(409, 'mfa_already_enrolled', 'Segundo fator já ativo');
    return HttpResponse.json({ otpauthUri });
  }),
  http.post('/__admin/auth/mfa/enrollment/confirm', async ({ request }) => {
    const session = readPreviewSession();
    if (!session) return unauthenticated();
    const parsed = codeBody.safeParse(await request.json());
    if (!parsed.success || parsed.data.code !== previewCode)
      return coded(422, 'mfa_invalid_code', 'Código inválido');
    const next = {
      ...session,
      mfa: true,
      enrolled: true,
      recentMfaUntil: Date.now() + stepUpWindowMs,
    };
    writePreviewSession(next);
    return HttpResponse.json({ session: toContract(next), recoveryCodes: recoveryCodes() });
  }),
  http.post('/__admin/auth/mfa/challenge', async ({ request }) => {
    const session = readPreviewSession();
    if (!session) return unauthenticated();
    const parsed = codeBody.safeParse(await request.json());
    if (!parsed.success || parsed.data.code !== previewCode) {
      const failures = session.failures + 1;
      if (failures >= lockoutAfter) {
        sessionStorage.removeItem(sessionKey);
        return unauthenticated();
      }
      writePreviewSession({ ...session, failures });
      return coded(422, 'mfa_invalid_code', 'Código inválido');
    }
    const next = {
      ...session,
      mfa: true,
      failures: 0,
      recentMfaUntil: Date.now() + stepUpWindowMs,
    };
    writePreviewSession(next);
    return HttpResponse.json({ session: toContract(next) });
  }),
  http.post('/__admin/auth/mfa/recovery', async ({ request }) => {
    const session = readPreviewSession();
    if (!session) return unauthenticated();
    const body = (await request.json()) as { recoveryCode?: string };
    if (body.recoveryCode !== previewRecoveryCode)
      return coded(422, 'mfa_invalid_code', 'Código inválido');
    const next = { ...session, mfa: false, enrolled: false, failures: 0 };
    writePreviewSession(next);
    return HttpResponse.json({ session: toContract(next) });
  }),
  http.post('/__admin/auth/step-up', async ({ request }) => {
    const session = readPreviewSession();
    if (!session?.mfa) return unauthenticated();
    const parsed = codeBody.safeParse(await request.json());
    if (!parsed.success || parsed.data.code !== previewCode)
      return coded(422, 'mfa_invalid_code', 'Código inválido');
    const next = { ...session, recentMfaUntil: Date.now() + stepUpWindowMs };
    writePreviewSession(next);
    return HttpResponse.json({ session: toContract(next) });
  }),
  http.post('/__admin/auth/recovery-codes', () => {
    const session = readPreviewSession();
    if (!session?.mfa) return unauthenticated();
    if (session.recentMfaUntil <= Date.now())
      return coded(403, 'recent_mfa_required', 'Confirme o segundo fator');
    return HttpResponse.json({ recoveryCodes: recoveryCodes() });
  }),
  http.post('/__admin/auth/logout', () => {
    sessionStorage.removeItem(sessionKey);
    return HttpResponse.json({ ok: true });
  }),
];
