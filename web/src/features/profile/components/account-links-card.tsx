import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';
import { IconTile } from '@/shared/ui/icon-tile';
import { listRowClass } from '@/shared/ui/list-row';
import type { PlanTier } from '@/features/auth';

type LinkTarget = '/perfil/notificacoes' | '/perfil/privacidade' | '/plano';
type LinkKey = 'notifications' | 'privacy' | 'plan';
type RowTone = 'sunken' | 'azulTint';

const links: { key: LinkKey; to: LinkTarget; icon: IconName; tone: RowTone }[] = [
  { key: 'notifications', to: '/perfil/notificacoes', icon: 'bell', tone: 'sunken' },
  { key: 'privacy', to: '/perfil/privacidade', icon: 'lock', tone: 'sunken' },
  { key: 'plan', to: '/plano', icon: 'card', tone: 'azulTint' },
];

export interface AccountLinksCardProps {
  plan: PlanTier;
  maxNotificationsPerDay: number;
}

export function AccountLinksCard({ plan, maxNotificationsPerDay }: AccountLinksCardProps) {
  const { t } = useTranslation('profile');
  const description: Record<LinkKey, string> = {
    notifications: t('links.notifications.body', { count: maxNotificationsPerDay }),
    privacy: t('links.privacy.body'),
    plan: t(plan === 'paid' ? 'links.plan.paid' : 'links.plan.free'),
  };
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-1.5 text-t3 font-extrabold">{t('links.title')}</h2>
      {links.map((link) => (
        <Link key={link.key} to={link.to} className={listRowClass}>
          <IconTile icon={link.icon} tone={link.tone} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-lab font-bold">{t(`links.${link.key}.title`)}</span>
            <span className="text-sm text-muted">{description[link.key]}</span>
          </span>
          <Icon name="chevronRight" size={20} className="text-muted" />
        </Link>
      ))}
    </Card>
  );
}
