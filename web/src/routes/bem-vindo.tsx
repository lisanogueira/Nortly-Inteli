import { createFileRoute, redirect } from '@tanstack/react-router';
import { meQueryOptions } from '@/features/auth';
import { LandingPage } from '@/features/marketing';

export const Route = createFileRoute('/bem-vindo')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(meQueryOptions()).catch(() => null);
    if (user) throw redirect({ to: user.onboardingCompleted ? '/' : '/onboarding' });
  },
  component: LandingPage,
});
