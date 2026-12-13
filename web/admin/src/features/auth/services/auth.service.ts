import { toApiError } from '@/shared/lib/api-error';
import { adminEnv } from '@admin/shared/lib/env';
import { adminHttp, setAdminCsrfToken } from '@admin/shared/lib/http';
import type { AdminSession } from '../interfaces/session.interface';
import { adminSessionDtoSchema, type AdminSessionDto } from '../schemas/session.schema';

function toAdminSession(dto: AdminSessionDto): AdminSession {
  return {
    stage: dto.stage,
    memberId: dto.member.id,
    name: dto.member.name,
    email: dto.member.email,
    role: dto.member.role,
    capabilities: dto.capabilities,
    idleExpiresAt: dto.idleExpiresAt,
    absoluteExpiresAt: dto.absoluteExpiresAt,
    recentMfaUntil: dto.recentMfaUntil,
  };
}

export function readSession(data: unknown): AdminSession {
  const dto = adminSessionDtoSchema.parse(data);
  setAdminCsrfToken(dto.csrfToken);
  return toAdminSession(dto);
}

export async function getSession() {
  try {
    const result = await adminHttp.get<unknown>('/auth/session', {
      polling: true,
      silentUnauthorized: true,
    });
    return readSession(result.data);
  } catch (error) {
    if (toApiError(error).status === 401) {
      setAdminCsrfToken(null);
      return null;
    }
    throw error;
  }
}

export function googleStartUrl(invite?: string): string {
  const base = `${adminEnv.apiUrl}/admin/auth/google/start`;
  return invite ? `${base}?invite=${encodeURIComponent(invite)}` : base;
}

export async function logout() {
  try {
    await adminHttp.post('/auth/logout');
  } finally {
    setAdminCsrfToken(null);
  }
}

export async function previewSignIn(role: 'founder' | 'reviewer' | 'newcomer') {
  const result = await adminHttp.post<unknown>('/preview/google', { role });
  return readSession(result.data);
}

export async function previewAcceptInvite(token: string) {
  const result = await adminHttp.post<unknown>('/preview/invite', { token });
  return readSession(result.data);
}
