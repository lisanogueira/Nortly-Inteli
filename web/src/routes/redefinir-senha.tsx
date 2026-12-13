import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ResetPasswordPage } from '@/features/auth';

const searchSchema = z.object({ token: z.string().optional().catch(undefined) });

function ResetPasswordRoute() {
  const { token } = Route.useSearch();
  return <ResetPasswordPage token={token} />;
}

export const Route = createFileRoute('/redefinir-senha')({
  validateSearch: searchSchema,
  component: ResetPasswordRoute,
});
