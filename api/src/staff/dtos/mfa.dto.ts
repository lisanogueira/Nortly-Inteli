import { z } from 'zod';
import { adminSessionSchema } from './admin-session.dto';

export const mfaCodeBodySchema = z.strictObject({
  code: z.string().trim().min(1).max(16),
});

export type MfaCodeBody = z.output<typeof mfaCodeBodySchema>;

export const recoveryCodeBodySchema = z.strictObject({
  recoveryCode: z.string().trim().min(1).max(32),
});

export type RecoveryCodeBody = z.output<typeof recoveryCodeBodySchema>;

export const mfaEnrollmentResponseSchema = z.strictObject({
  otpauthUri: z.string().startsWith('otpauth://totp/'),
});

export type MfaEnrollmentResponse = z.output<typeof mfaEnrollmentResponseSchema>;

export const adminSessionResponseSchema = z.strictObject({
  session: adminSessionSchema,
});

export type AdminSessionResponse = z.output<typeof adminSessionResponseSchema>;

export const recoveryCodesResponseSchema = z.strictObject({
  recoveryCodes: z.array(z.string()).length(10),
});

export type RecoveryCodesResponse = z.output<typeof recoveryCodesResponseSchema>;

export const mfaEnrollmentConfirmationSchema = z.strictObject({
  session: adminSessionSchema,
  recoveryCodes: z.array(z.string()).length(10),
});

export type MfaEnrollmentConfirmation = z.output<typeof mfaEnrollmentConfirmationSchema>;
