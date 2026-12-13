import { createFileRoute, redirect } from '@tanstack/react-router';
import { ForgotPasswordPage, meQueryOptions } from '@/features/auth';

export const Route = createFileRoute('/esqueci-senha')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(meQueryOptions()).catch(() => null);
    if (user) throw redirect({ to: user.onboardingCompleted ? '/' : '/onboarding' });
  },
  component: ForgotPasswordPage,
});
