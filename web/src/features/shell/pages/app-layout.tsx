import type { ReactNode } from 'react';
import { Outlet, useRouterState } from '@tanstack/react-router';
import { useLogout } from '@/features/auth';
import { AppSidebar } from '../components/app-sidebar';
import { Tour } from '@/shared/ui/tour';
import { useTheme } from '../hooks/use-theme';
import { useTours } from '../hooks/use-tours';
import { useUserMenu } from '../hooks/use-user-menu';
import { useShellSummary } from '../hooks/use-shell-summary';

export interface AppLayoutProps {
  overlay?: ReactNode;
}

export function AppLayout({ overlay }: AppLayoutProps) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const summary = useShellSummary();
  const menu = useUserMenu();
  const theme = useTheme();
  const session = useLogout();
  const tours = useTours(pathname);
  const user =
    summary.status === 'success'
      ? {
          name: summary.summary.user.name,
          avatarUrl: summary.summary.user.avatarUrl,
          level: summary.summary.xp.level,
        }
      : null;
  return (
    <div className="flex min-h-screen bg-bg">
      <AppSidebar
        pathname={pathname}
        user={user}
        account={{
          menu,
          theme,
          loggingOut: session.loggingOut,
          onLogout: session.logout,
          onStartTour: tours.canStart
            ? () => {
                menu.close();
                tours.start();
              }
            : null,
        }}
      />
      <Outlet />
      {tours.open ? null : overlay}
      <Tour
        open={tours.open}
        steps={tours.steps}
        step={tours.step}
        labels={tours.labels}
        onStepChange={tours.setStep}
        onClose={tours.close}
        onFinish={tours.finish}
      />
    </div>
  );
}
