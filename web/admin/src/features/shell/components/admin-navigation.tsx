import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';
import { Logo } from '@/shared/ui/logo';
import { Button } from '@/shared/ui/button';
import { RegenerateRecoveryCodes, useAdminSession } from '@admin/features/auth';
import { adminEnv } from '@admin/shared/lib/env';
import { isAreaIntegrated } from '@admin/shared/lib/integrations';
interface Item {
  to: '/' | '/mentores' | '/trilhas' | '/denuncias' | '/usuarios' | '/configuracoes' | '/equipe';
  label: string;
  icon: IconName;
  founder?: boolean;
}
const activeLink = { className: 'bg-teal-tint text-teal-deep' };
const inactiveLink = { className: 'hover:bg-sunken' };
const items: Item[] = [
  { to: '/', label: 'overview', icon: 'album' },
  { to: '/mentores', label: 'mentors', icon: 'shield' },
  { to: '/trilhas', label: 'trails', icon: 'trail' },
  { to: '/denuncias', label: 'reports', icon: 'flag' },
  { to: '/usuarios', label: 'users', icon: 'users', founder: true },
  { to: '/configuracoes', label: 'settings', icon: 'bell', founder: true },
  { to: '/equipe', label: 'team', icon: 'key', founder: true },
];
export function AdminNavigation({ close }: { close: () => void }) {
  const { t } = useTranslation('admin');
  const { session, signOut } = useAdminSession();
  return (
    <div className="flex h-full flex-col gap-6 bg-surface px-4 py-7">
      <Link to="/" onClick={close} className="flex flex-col gap-2 px-3">
        <Logo />
        <span className="text-sm text-muted">{t('nav.label')}</span>
      </Link>
      <nav aria-label={t('nav.label')} className="flex flex-1 flex-col gap-1.5">
        {items
          .filter((item) => !item.founder || session?.role === 'founder')
          .map((item) =>
            isAreaIntegrated(item.to) ? (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                activeOptions={{ exact: item.to === '/' }}
                activeProps={activeLink}
                inactiveProps={inactiveLink}
                className="flex min-h-14 items-center gap-3 rounded-16 px-4 font-bold"
              >
                <Icon name={item.icon} />
                {t(`nav.${item.label}`)}
              </Link>
            ) : (
              <span
                key={item.to}
                aria-disabled="true"
                className="flex min-h-14 items-center gap-3 rounded-16 px-4 font-bold text-muted opacity-60"
              >
                <Icon name={item.icon} />
                {t(`nav.${item.label}`)}
                <span className="ml-auto text-xs font-semibold">{t('nav.unavailable')}</span>
              </span>
            ),
          )}
      </nav>
      {adminEnv.apiMock && (
        <Link to="/estados" onClick={close} className="px-3 text-sm font-semibold text-muted">
          {t('nav.states')}
        </Link>
      )}
      <div className="flex items-center gap-3 rounded-20 bg-sunken p-3">
        <span className="flex size-10 items-center justify-center rounded-12 bg-violet-tint font-display font-extrabold text-violet-deep">
          {session?.name.slice(0, 1)}
        </span>
        <div className="flex min-w-0 flex-col">
          <strong className="text-sm">{t(`roles.${session?.role ?? 'reviewer'}`)}</strong>
          <span className="truncate text-xs text-muted">{session?.email}</span>
        </div>
      </div>
      <RegenerateRecoveryCodes />
      <Button variant="ghost" className="justify-start" onClick={signOut}>
        <Icon name="logout" />
        {t('nav.logout')}
      </Button>
    </div>
  );
}
