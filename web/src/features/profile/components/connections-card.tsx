import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { buttonVariants } from '@/shared/ui/button-variants';
import { IconTile } from '@/shared/ui/icon-tile';
import type { IconName } from '@/shared/ui/icon-registry';
import { GithubConnectForm } from './github-connect-form';
import type { ConnectionsController } from '../hooks/use-connections';
import type { ConnectionProvider, ProfileConnections } from '../interfaces/profile.interface';

const providers: { id: ConnectionProvider; icon: IconName; tone: 'azulTint' | 'sunken' }[] = [
  { id: 'linkedin', icon: 'linkedin', tone: 'azulTint' },
  { id: 'github', icon: 'github', tone: 'sunken' },
];

export interface ConnectionsCardProps {
  connections: ProfileConnections;
  controller: ConnectionsController;
}

export function ConnectionsCard({ connections, controller }: ConnectionsCardProps) {
  const { t } = useTranslation('profile');
  return (
    <Card padding="none" className="gap-0 px-7 py-4">
      <h2 className="pt-2 pb-0.5 text-t3 font-extrabold">{t('connections.title')}</h2>
      <p className="pb-1.5 text-sm text-muted">{t('connections.intro')}</p>
      <div className="flex flex-wrap items-start gap-3.5 py-3.5">
        <IconTile icon="trophy" tone="brasaTint" />
        <span className="flex min-w-0 flex-[1_1_180px] flex-col gap-0.5">
          <span className="text-lab font-bold">{t('connections.ideas.title')}</span>
          <span className="text-sm text-muted">{t('connections.ideas.body')}</span>
        </span>
        <Link to="/edital" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          {t('connections.ideas.cta')}
        </Link>
      </div>
      {providers.map((provider) => {
        const handle = connections[provider.id];
        if (provider.id === 'linkedin' && !handle) return null;
        const showForm = provider.id === 'github' && !handle;
        const action = showForm ? null : (
          <Button
            size="sm"
            variant="secondary"
            loading={controller.pendingProvider === provider.id}
            onClick={() => {
              controller.toggle(provider.id, false);
            }}
          >
            {t('connections.disconnect')}
          </Button>
        );
        return (
          <div
            key={provider.id}
            className="flex flex-wrap items-start gap-3.5 border-t border-solid border-line py-3.5"
          >
            <IconTile icon={provider.icon} tone={provider.tone} />
            <span className="flex min-w-0 flex-[1_1_180px] flex-col gap-0.5">
              <span className="text-lab font-bold">{t(`connections.${provider.id}.title`)}</span>
              <span className="text-sm text-muted">{t(`connections.${provider.id}.body`)}</span>
              {handle ? (
                <span className="text-sm font-bold text-teal-deep">
                  {t('connections.connectedAs', { handle })}
                </span>
              ) : null}
              {showForm ? (
                <GithubConnectForm
                  controller={controller}
                  loading={controller.pendingProvider === provider.id}
                />
              ) : null}
            </span>
            {action}
          </div>
        );
      })}
    </Card>
  );
}
