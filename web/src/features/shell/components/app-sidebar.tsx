import { Link } from '@tanstack/react-router';
import { IndependenceNote } from '@/features/legal';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import { Logo, LogoMark } from '@/shared/ui/logo';
import { Skeleton } from '@/shared/ui/skeleton';
import type { ThemeController } from '../hooks/use-theme';
import type { UserMenuController } from '../hooks/use-user-menu';
import { navItems } from '../navigation/nav-items';
import { UserMenu, type SidebarUser } from './user-menu';

export interface SidebarAccount {
  menu: UserMenuController;
  theme: ThemeController;
  loggingOut: boolean;
  onLogout: () => void;
  onStartTour: (() => void) | null;
}

export interface AppSidebarProps {
  pathname: string;
  user: SidebarUser | null;
  account: SidebarAccount;
}

export function AppSidebar({ pathname, user, account }: AppSidebarProps) {
  const { t } = useTranslation('shell');
  return (
    <aside
      aria-label={t('nav.label')}
      className="box-border hidden w-[88px] flex-none border-r border-solid border-line bg-surface md:block lg:w-[264px]"
    >
      <div className="sticky top-0 box-border flex h-screen flex-col gap-1.5 px-3 py-7 lg:px-[18px] [@media(max-height:800px)]:py-4">
        <Link
          to="/"
          aria-label={t('nav.home')}
          className="flex px-3 pb-6 no-underline lg:px-3 [@media(max-height:800px)]:pb-3"
        >
          <Logo className="hidden lg:flex" />
          <LogoMark className="lg:hidden" />
        </Link>
        <nav className="flex flex-col gap-1.5 [@media(max-height:800px)]:gap-0.5">
          {navItems.map((item) => {
            const active = item.matches(pathname);
            return (
              <Link
                key={item.key}
                to={item.to}
                data-nav={item.key}
                aria-current={active ? 'page' : undefined}
                aria-label={t(`nav.${item.key}`)}
                className={cn(
                  'flex min-h-[52px] items-center justify-center gap-3.5 rounded-26 px-4 text-body font-bold no-underline transition-colors lg:justify-start [@media(max-height:800px)]:min-h-11',
                  active ? 'bg-teal text-ink' : 'text-ink-2 hover:bg-sunken',
                )}
              >
                <Icon name={item.icon} />
                <span className="hidden lg:inline">{t(`nav.${item.key}`)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex-1" />
        <IndependenceNote className="hidden px-2 pb-3 lg:block [@media(max-height:800px)]:hidden" />
        {user ? (
          <UserMenu
            user={user}
            menu={account.menu}
            theme={account.theme}
            loggingOut={account.loggingOut}
            onLogout={account.onLogout}
            onStartTour={account.onStartTour}
          />
        ) : (
          <Skeleton className="h-[72px] rounded-24" />
        )}
      </div>
    </aside>
  );
}
