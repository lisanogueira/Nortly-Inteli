import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import { LogoMark } from '@/shared/ui/logo';
import { navItems, type NavItem, type NavKey } from '../navigation/nav-items';

const phoneKeys: NavKey[] = ['simulado', 'writing', 'trail', 'projeto', 'profile'];
const insideTrail: NavKey[] = ['edital', 'progress', 'album', 'community'];

const phoneItems = phoneKeys.flatMap((key) => navItems.filter((item) => item.key === key));

function isActive(item: NavItem, pathname: string): boolean {
  if (item.matches(pathname)) return true;
  return (
    item.key === 'trail' &&
    navItems.some((other) => insideTrail.includes(other.key) && other.matches(pathname))
  );
}

const itemClass =
  'flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-20 px-1 pb-2 text-[12px] leading-none font-bold no-underline';

export interface MobileNavProps {
  pathname: string;
}

export function MobileNav({ pathname }: MobileNavProps) {
  const { t } = useTranslation('shell');
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-30 flex items-stretch gap-1 border-t-[2.5px] border-ink bg-surface px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] md:hidden"
    >
      {phoneItems.map((item) => {
        const active = isActive(item, pathname);
        const center = item.key === 'trail';
        return (
          <Link
            key={item.key}
            to={item.to}
            data-nav={item.key}
            aria-current={active ? 'page' : undefined}
            className={cn(
              itemClass,
              active ? 'text-ink' : 'text-ink-2',
              active && !center ? 'bg-teal' : '',
            )}
          >
            {center ? (
              <span className="-mt-9 flex size-[66px] flex-none items-center justify-center rounded-full bg-ouro pop-ink-sm">
                <LogoMark height={40} />
              </span>
            ) : (
              <Icon name={item.icon} size={22} />
            )}
            <span className="max-w-full truncate">{t(`nav.${item.key}`)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
