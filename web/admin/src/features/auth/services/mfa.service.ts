import { adminHttp } from '@admin/shared/lib/http';
import {
  enrollmentConfirmationDtoSchema,
  enrollmentDtoSchema,
  recoveryCodesDtoSchema,
  sessionEnvelopeDtoSchema,
} from '../schemas/mfa.schema';
import { readSession } from './auth.service';

export async function startEnrollment() {
  const result = await adminHttp.post<unknown>('/auth/mfa/enrollment');
  return enrollmentDtoSchema.parse(result.data).otpauthUri;
}

export async function confirmEnrollment(code: string) {
  const result = await adminHttp.post<unknown>('/auth/mfa/enrollment/confirm', { code });
  const dto = enrollmentConfirmationDtoSchema.parse(result.data);
  return { session: readSession(dto.session), recoveryCodes: dto.recoveryCodes };
}

export async function submitChallenge(code: string) {
  const result = await adminHttp.post<unknown>('/auth/mfa/challenge', { code });
  return readSession(sessionEnvelopeDtoSchema.parse(result.data).session);
}

export async function submitRecovery(recoveryCode: string) {
  const result = await adminHttp.post<unknown>('/auth/mfa/recovery', { recoveryCode });
  return readSession(sessionEnvelopeDtoSchema.parse(result.data).session);
}

export async function submitStepUp(code: string) {
  const result = await adminHttp.post<unknown>('/auth/step-up', { code });
  return readSession(sessionEnvelopeDtoSchema.parse(result.data).session);
}

export async function regenerateRecoveryCodes(idempotencyKey: string) {
  const result = await adminHttp.post<unknown>('/auth/recovery-codes', undefined, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return recoveryCodesDtoSchema.parse(result.data).recoveryCodes;
}
