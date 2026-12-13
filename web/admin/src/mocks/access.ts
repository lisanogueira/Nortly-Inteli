import { HttpResponse } from 'msw';
import { z } from 'zod';
import { isTeamSessionAllowed } from './control-fixtures/team-fixture';
const storedSession = z.object({
  name: z.string(),
  email: z.email(),
  role: z.enum(['founder', 'reviewer']),
  mfa: z.boolean(),
  expiresAt: z.number(),
  enrolled: z.boolean().default(true),
  recentMfaUntil: z.number().default(0),
  failures: z.number().default(0),
});
export type PreviewSession = z.infer<typeof storedSession>;
export const sessionKey = 'nortly-admin-preview-session';
export function readPreviewSession() {
  try {
    const raw = sessionStorage.getItem(sessionKey);
    if (!raw) return null;
    const result = storedSession.safeParse(JSON.parse(raw));
    return result.success &&
      result.data.expiresAt > Date.now() &&
      isTeamSessionAllowed(result.data.email, result.data.role)
      ? result.data
      : null;
  } catch {
    return null;
  }
}
export function writePreviewSession(session: PreviewSession) {
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
}
export function scenarioOf(request: Request) {
  return request.headers.get('x-admin-scenario') ?? 'normal';
}
export function coded(status: number, code: string, message: string, details?: unknown) {
  return HttpResponse.json({ code, message, details }, { status });
}
export function mockGate(request: Request, founderOnly = false) {
  const session = readPreviewSession();
  if (!session || !session.mfa || scenarioOf(request) === 'expired')
    return coded(401, 'admin_session_expired', 'Sessão expirada');
  if ((founderOnly && session.role !== 'founder') || scenarioOf(request) === 'forbidden')
    return coded(403, 'forbidden', 'Sem permissão');
  if (scenarioOf(request) === 'error') return coded(503, 'unavailable', 'Serviço indisponível');
  return null;
}

export function recentMfaGate() {
  const session = readPreviewSession();
  return session && session.recentMfaUntil > Date.now()
    ? null
    : coded(403, 'recent_mfa_required', 'Confirme o segundo fator');
}
