import { createFileRoute, redirect } from '@tanstack/react-router';
import { meQueryOptions } from '@/features/auth';
import { StickerRevealHost } from '@/features/album';
import { AppLayout, summaryQueryOptions } from '@/features/shell';

export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(meQueryOptions()).catch(() => null);
    if (!user) throw redirect({ to: '/bem-vindo' });
    if (!user.onboardingCompleted) throw redirect({ to: '/onboarding' });
  },
  loader: ({ context }) => {
    void context.queryClient.query(summaryQueryOptions()).catch(() => undefined);
  },
  component: AppShell,
});

function AppShell() {
  return <AppLayout overlay={<StickerRevealHost />} />;
}
