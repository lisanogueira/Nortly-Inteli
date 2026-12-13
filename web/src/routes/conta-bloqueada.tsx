import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { AccountBlockedPage } from '@/features/general-states';

const searchSchema = z.object({
  motivo: z.enum(['suspended', 'banned']).catch('suspended'),
  ate: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/conta-bloqueada')({
  validateSearch: searchSchema,
  component: AccountBlockedPage,
});
