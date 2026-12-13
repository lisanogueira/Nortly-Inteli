import { z } from 'zod';
import type { AccountInfo, DeleteAccountInput } from '../interfaces/account.interface';

export const accountInfoSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  provider: z.enum(['email', 'google', 'github']),
  passwordChangedAt: z.string().nullable(),
  blocked: z.array(z.object({ id: z.string(), name: z.string() })),
  savedResults: z.object({ resume: z.number(), interview: z.number() }),
}) satisfies z.ZodType<AccountInfo>;

export const deleteConfirmationWord = 'EXCLUIR';

export const deleteAccountFormSchema = z.object({
  confirmation: z
    .string()
    .refine((value) => value.trim() === deleteConfirmationWord, 'Digite EXCLUIR para confirmar.'),
}) satisfies z.ZodType<DeleteAccountInput>;
