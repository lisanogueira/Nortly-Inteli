import { Link } from '@tanstack/react-router';
import { useState } from 'react';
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
  const [formOpen, setFormOpen] = useState(false);
  return (
    <Card padding="none" className="gap-0 px-5 py-3 md:px-7 md:py-4">
      <h2 className="pt-2 pb-0.5 text-t3 font-extrabold">{t('connections.title')}</h2>
      <p className="hidden pb-1.5 text-sm text-muted md:block">{t('connections.intro')}</p>
      <div className="flex flex-wrap items-center gap-3.5 py-2 md:items-start md:py-3.5">
        <IconTile icon="trophy" tone="brasaTint" className="hidden md:flex" />
        <span className="hidden min-w-0 flex-[1_1_180px] flex-col gap-0.5 md:flex">
          <span className="text-lab font-bold">{t('connections.ideas.title')}</span>
          <span className="hidden text-sm text-muted md:block">{t('connections.ideas.body')}</span>
        </span>
        <Link
          to="/extracurriculares"
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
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
            className="flex flex-wrap items-center gap-3.5 border-t border-solid border-line py-3.5 md:items-start"
          >
            <IconTile icon={provider.icon} tone={provider.tone} />
            <span className="flex min-w-0 flex-[1_1_120px] flex-col gap-0.5 md:flex-[1_1_180px]">
              <span className="text-lab font-bold">{t(`connections.${provider.id}.title`)}</span>
              <span className="hidden text-sm text-muted md:block">
                {t(`connections.${provider.id}.body`)}
              </span>
              {handle ? (
                <span className="text-sm font-bold text-teal-deep">
                  {t('connections.connectedAs', { handle })}
                </span>
              ) : null}
              {showForm ? (
                <div className={formOpen ? '' : 'hidden md:block'}>
                  <GithubConnectForm
                    controller={controller}
                    loading={controller.pendingProvider === provider.id}
                  />
                </div>
              ) : null}
            </span>
            {showForm && !formOpen ? (
              <Button
                size="sm"
                variant="secondary"
                className="md:hidden"
                onClick={() => {
                  setFormOpen(true);
                }}
              >
                {t('connections.connect')}
              </Button>
            ) : null}
            {action}
          </div>
        );
      })}
    </Card>
  );
}
