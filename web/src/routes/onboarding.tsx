import { createFileRoute, redirect } from '@tanstack/react-router';
import { meQueryOptions } from '@/features/auth';
import { OnboardingPage } from '@/features/onboarding';

export const Route = createFileRoute('/onboarding')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(meQueryOptions()).catch(() => null);
    if (user?.onboardingCompleted) throw redirect({ to: '/' });
    return { session: user ? { id: user.id, name: user.name } : null };
  },
  component: OnboardingRoute,
});

function OnboardingRoute() {
  const { session } = Route.useRouteContext();
  return <OnboardingPage session={session} />;
}
