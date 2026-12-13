import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';
import { StatePanel } from '@/shared/ui/state-panel';
import { buttonVariants } from '@/shared/ui/button-variants';
import { AdminPage } from '@admin/shared/ui/admin-page';
const entries = [
  ['empty', 'check'],
  ['error', 'offline'],
  ['forbidden', 'lock'],
  ['conflict', 'info'],
  ['expired', 'key'],
  ['search', 'user'],
] as const;
export function StatesPage() {
  const { t } = useTranslation('admin');
  return (
    <AdminPage title={t('states.title')} kicker={t('states.kicker')} lead={t('states.lead')}>
      <div className="grid gap-5 md:grid-cols-2">
        {entries.map(([key, icon]) => (
          <StatePanel
            key={key}
            icon={icon}
            title={t(`states.${key}`)}
            description={t(`states.${key}Body`)}
          >
            <Link
              to={key === 'expired' ? '/entrar' : '/mentores'}
              className={buttonVariants({ variant: 'secondary' })}
            >
              {t(key === 'expired' ? 'states.signIn' : 'states.mentors')}
            </Link>
          </StatePanel>
        ))}
      </div>
    </AdminPage>
  );
}
