import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { LoginPage, meQueryOptions } from '@/features/auth';

const searchSchema = z.object({ senhaRedefinida: z.boolean().optional().catch(undefined) });

function LoginRoute() {
  const search = Route.useSearch();
  return <LoginPage passwordReset={search.senhaRedefinida === true} />;
}

export const Route = createFileRoute('/entrar')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(meQueryOptions()).catch(() => null);
    if (user) throw redirect({ to: user.onboardingCompleted ? '/' : '/onboarding' });
  },
  component: LoginRoute,
});
