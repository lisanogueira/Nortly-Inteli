import { z } from 'zod';
import { adminSessionDtoSchema } from './session.schema';

export const enrollmentDtoSchema = z.object({ otpauthUri: z.string().min(1) });

export const enrollmentConfirmationDtoSchema = z.object({
  session: adminSessionDtoSchema,
  recoveryCodes: z.array(z.string()).length(10),
});

export const recoveryCodesDtoSchema = z.object({ recoveryCodes: z.array(z.string()).length(10) });

export const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) });

export const recoveryCodeSchema = z.object({ recoveryCode: z.string().trim().min(1) });

export const sessionEnvelopeDtoSchema = z.object({ session: adminSessionDtoSchema });

export type RecoveryValues = z.infer<typeof recoveryCodeSchema>;

export type CodeValues = z.infer<typeof codeSchema>;
