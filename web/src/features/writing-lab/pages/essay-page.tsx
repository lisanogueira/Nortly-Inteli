import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { useEssayPage } from '../hooks/use-essay-page';
import { EssayWorkspace } from './essay-workspace';

function BackLink() {
  const { t } = useTranslation('writingLab');
  return (
    <Link to="/redacao" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('editor.back')}
    </Link>
  );
}

export function EssayPage({ essayId }: { essayId: string }) {
  const { t } = useTranslation('writingLab');
  const state = useEssayPage(essayId);
  const kicker = t('title');

  if (state.status === 'loading') {
    return (
      <AppPage kicker={kicker} title="">
        <Skeleton className="h-96 w-full rounded-28" />
      </AppPage>
    );
  }
  if (state.status === 'notFound' || state.status === 'error') {
    const notFound = state.status === 'notFound';
    return (
      <AppPage
        kicker={kicker}
        title={t(notFound ? 'errors.notFound' : 'errors.title')}
        back={<BackLink />}
      >
        <StatePanel
          icon={notFound ? 'document' : 'offline'}
          tone={notFound ? 'sunken' : 'erroTint'}
          title={t(notFound ? 'errors.notFound' : 'errors.title')}
          description={t(notFound ? 'errors.notFoundBody' : 'errors.body')}
          {...(state.status === 'error'
            ? { actionLabel: t('errors.retry'), onAction: state.retry }
            : {})}
        />
      </AppPage>
    );
  }
  const { essay } = state;
  return (
    <AppPage
      kicker={kicker}
      title={essay.title}
      lead={essay.prompt.text}
      leadOnPhone
      back={<BackLink />}
    >
      <EssayWorkspace key={essay.id} essay={essay} />
    </AppPage>
  );
}
