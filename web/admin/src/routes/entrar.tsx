import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { LoginPage } from '@admin/features/auth';

const searchSchema = z.object({
  erro: z
    .enum(['acesso_negado', 'convite_invalido', 'convite_email', 'mfa_bloqueado'])
    .optional()
    .catch(undefined),
  convite: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/entrar')({
  validateSearch: searchSchema,
  component: LoginPage,
});
