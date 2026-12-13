import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Icon } from '@/shared/ui/icon';
import { Spinner } from '@/shared/ui/spinner';
import type { ThemeController } from '../hooks/use-theme';
import type { UserMenuController } from '../hooks/use-user-menu';

export interface SidebarUser {
  name: string;
  avatarUrl: string | null;
  level: number;
}

export interface UserMenuProps {
  user: SidebarUser;
  menu: UserMenuController;
  theme: ThemeController;
  loggingOut: boolean;
  onLogout: () => void;
  onStartTour: (() => void) | null;
}

const itemClass =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-16 border-0 bg-transparent px-3 text-left text-body font-bold text-ink no-underline hover:bg-sunken';

export function UserMenu({ user, menu, theme, loggingOut, onLogout, onStartTour }: UserMenuProps) {
  const { t } = useTranslation('shell');
  return (
    <div id={menu.rootId} className="relative">
      {menu.open ? (
        <div
          role="menu"
          aria-label={t('userMenu.label')}
          className="absolute bottom-full left-0 z-30 mb-2 box-border flex w-[248px] animate-fade flex-col gap-1 rounded-24 bg-surface p-2 shadow-nav"
        >
          <Link to="/perfil" role="menuitem" className={itemClass} onClick={menu.close}>
            <Icon name="user" size={20} />
            {t('userMenu.profile')}
          </Link>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={theme.dark}
            className={itemClass}
            onClick={() => {
              theme.setDark(!theme.dark);
            }}
          >
            <Icon name="moon" size={20} />
            <span className="flex-1">{t('userMenu.darkTheme')}</span>
            <span
              aria-hidden="true"
              className={cn(
                'relative h-6 w-10 flex-none rounded-12 transition-colors',
                theme.dark ? 'bg-teal-deep' : 'bg-control',
              )}
            >
              <span
                className={cn(
                  'absolute top-1 size-4 rounded-8 bg-surface transition-[left] duration-150',
                  theme.dark ? 'left-5' : 'left-1',
                )}
              />
            </span>
          </button>
          {onStartTour ? (
            <button type="button" role="menuitem" className={itemClass} onClick={onStartTour}>
              <Icon name="info" size={20} />
              {t('userMenu.tour')}
            </button>
          ) : null}
          <div className="mx-3 my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            disabled={loggingOut}
            className={cn(itemClass, 'text-erro-deep hover:bg-erro-tint')}
            onClick={onLogout}
          >
            {loggingOut ? <Spinner /> : <Icon name="logout" size={20} />}
            {t('userMenu.logout')}
          </button>
        </div>
      ) : null}
      <button
        id={menu.triggerId}
        data-tour="account"
        type="button"
        aria-haspopup="menu"
        aria-expanded={menu.open}
        aria-label={t('userMenu.open', { name: user.name })}
        onClick={menu.toggle}
        className={cn(
          'box-border flex w-full cursor-pointer items-center justify-center gap-3 rounded-24 border-0 p-2 text-left hover:bg-line lg:justify-start lg:bg-sunken lg:px-3 lg:py-3',
          menu.open && 'bg-line lg:bg-line',
        )}
      >
        <Avatar name={user.name} src={user.avatarUrl} />
        <span className="hidden min-w-0 flex-1 flex-col lg:flex">
          <span className="truncate text-lab font-bold text-ink">{user.name}</span>
          <span className="text-sm text-ink-2">{t('sidebar.level', { level: user.level })}</span>
        </span>
        <Icon name="more" size={20} className="hidden text-muted lg:block" />
      </button>
    </div>
  );
}
