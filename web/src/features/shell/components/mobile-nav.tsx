import { Link } from '@tanstack/react-router';
import { InstallAppMenuItem } from '@/features/install';
import { IndependenceNote } from '@/features/legal';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { ThemeController } from '../hooks/use-theme';
import { navItems, type NavKey } from '../navigation/nav-items';

const primaryKeys: NavKey[] = ['trail', 'simulado', 'writing', 'projeto'];

const itemClass =
  'flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-20 px-1 text-[12px] leading-none font-bold no-underline';

export interface MobileNavProps {
  pathname: string;
  theme: ThemeController;
  onLogout: () => void;
}

export function MobileNav({ pathname, theme, onLogout }: MobileNavProps) {
  const { t } = useTranslation('shell');
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = navItems.filter((item) => primaryKeys.includes(item.key));
  const more = navItems.filter((item) => !primaryKeys.includes(item.key));
  const moreActive = more.some((item) => item.matches(pathname));
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-30 border-t-[2.5px] border-ink bg-surface px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] md:hidden"
    >
      {moreOpen ? (
        <div
          id="mobile-nav-more"
          className="absolute inset-x-3 bottom-[calc(100%+10px)] flex max-h-[calc(100dvh-104px)] flex-col gap-1 overflow-y-auto rounded-24 bg-surface p-2 pop-ink"
        >
          {more.map((item) => {
            const active = item.matches(pathname);
            return (
              <Link
                key={item.key}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setMoreOpen(false);
                }}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-16 px-4 text-body font-bold no-underline',
                  active ? 'bg-teal text-ink' : 'text-ink hover:bg-sunken',
                )}
              >
                <Icon name={item.icon} size={20} />
                {t(`nav.${item.key}`)}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => {
              theme.setDark(!theme.dark);
            }}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-16 border-0 bg-transparent px-4 text-body font-bold text-ink hover:bg-sunken"
          >
            <Icon name={theme.dark ? 'sun' : 'moon'} size={20} />
            {t(theme.dark ? 'nav.lightTheme' : 'nav.darkTheme')}
          </button>
          <InstallAppMenuItem />
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-16 border-0 bg-transparent px-4 text-body font-bold text-ink-2 hover:bg-sunken"
          >
            <Icon name="logout" size={20} />
            {t('nav.logout')}
          </button>
          <IndependenceNote className="px-4 pt-2" />
        </div>
      ) : null}
      <div className="flex items-stretch gap-1">
        {primary.map((item) => {
          const active = item.matches(pathname);
          return (
            <Link
              key={item.key}
              to={item.to}
              data-nav={item.key}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setMoreOpen(false);
              }}
              className={cn(itemClass, active ? 'bg-teal text-ink' : 'text-ink-2')}
            >
              <Icon name={item.icon} size={22} />
              <span className="max-w-full truncate">{t(`nav.${item.key}`)}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="mobile-nav-more"
          onClick={() => {
            setMoreOpen((open) => !open);
          }}
          className={cn(
            itemClass,
            'cursor-pointer border-0',
            moreActive || moreOpen ? 'bg-teal text-ink' : 'bg-transparent text-ink-2',
          )}
        >
          <Icon name={moreOpen ? 'close' : 'menu'} size={22} />
          <span>{t('nav.more')}</span>
        </button>
      </div>
    </nav>
  );
}
