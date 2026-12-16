import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';
import { IconTile } from '@/shared/ui/icon-tile';
import { listRowClass } from '@/shared/ui/list-row';

type CandidacyTarget = '/edital' | '/redacao' | '/simulado' | '/projeto';
type CandidacyKey = 'documents' | 'essays' | 'simulado' | 'project';
type CandidacyTone = 'tealTint' | 'azulTint' | 'brasaTint' | 'violetTint';

const links: { key: CandidacyKey; to: CandidacyTarget; icon: IconName; tone: CandidacyTone }[] = [
  { key: 'documents', to: '/edital', icon: 'document', tone: 'tealTint' },
  { key: 'essays', to: '/redacao', icon: 'edit', tone: 'azulTint' },
  { key: 'simulado', to: '/simulado', icon: 'timer', tone: 'brasaTint' },
  { key: 'project', to: '/projeto', icon: 'users', tone: 'violetTint' },
];

export function CandidacyLinksCard() {
  const { t } = useTranslation('profile');
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-0.5 text-t3 font-extrabold">{t('candidacy.title')}</h2>
      <p className="pb-1.5 text-sm text-muted">{t('candidacy.intro')}</p>
      <div className="grid gap-x-6 lg:grid-cols-2">
        {links.map((link) => (
          <Link key={link.key} to={link.to} className={listRowClass}>
            <IconTile icon={link.icon} tone={link.tone} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-lab font-bold">{t(`candidacy.${link.key}.title`)}</span>
              <span className="text-sm text-muted">{t(`candidacy.${link.key}.body`)}</span>
            </span>
            <Icon name="chevronRight" size={20} className="text-muted" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
