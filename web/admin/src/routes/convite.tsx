import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { InvitePage } from '@admin/features/auth';

const searchSchema = z.object({
  token: z.string().min(1).max(512).optional().catch(undefined),
});

export const Route = createFileRoute('/convite')({
  validateSearch: searchSchema,
  component: InvitePage,
});
