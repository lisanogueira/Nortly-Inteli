import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { AuditSection } from '../components/audit-section';
import { TeamSection } from '../components/team-section';

const teamTabs = ['team', 'audit'] as const;

export function TeamPage() {
  const { t } = useTranslation('adminTeam');
  const [tab, setTab] = useState<(typeof teamTabs)[number]>('team');
  return (
    <AdminPage title={t('title')} kicker={t('kicker')}>
      <div className="flex flex-wrap gap-3" aria-label={t('section')}>
        {teamTabs.map((item) => (
          <Button
            key={item}
            variant={tab === item ? 'primary' : 'secondary'}
            aria-pressed={tab === item}
            onClick={() => {
              setTab(item);
            }}
          >
            {t(item)}
          </Button>
        ))}
      </div>
      {tab === 'audit' ? <AuditSection /> : <TeamSection />}
    </AdminPage>
  );
}
