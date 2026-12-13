import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { BackLink } from '../components/back-link';
import { FeedSkeleton } from '../components/feed-skeleton';
import { ModerationDialogs } from '../components/moderation-dialogs';
import { useCommunityKickers } from '../hooks/use-community-page';
import { useModeration } from '../hooks/use-moderation';
import { useStudyRoomPage } from '../hooks/use-study-room-page';
import { RoomOverview } from './room-overview';
import { RoomSessionView } from './room-session-view';

export interface StudyRoomPageProps {
  roomId: string;
}

export function StudyRoomPage({ roomId }: StudyRoomPageProps) {
  const { t } = useTranslation('community');
  const page = useStudyRoomPage(roomId);
  const moderation = useModeration();
  const { tabKicker } = useCommunityKickers();
  const frame = {
    kicker: tabKicker,
    title: t('room.detailsKicker'),
    back: <BackLink to="rooms" label={t('room.back')} />,
  } as const;

  if (page.status === 'loading') {
    return (
      <AppPage {...frame}>
        <FeedSkeleton rows={2} height="h-64" />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage {...frame}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('errors.title')}
          description={t('errors.body')}
          actionLabel={t('errors.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  if (page.status === 'notFound') {
    return (
      <AppPage {...frame}>
        <StatePanel
          icon="info"
          title={t('room.notFoundTitle')}
          description={t('room.notFoundBody')}
        />
      </AppPage>
    );
  }
  if (page.status === 'cancelled' || page.status === 'full') {
    const cancelled = page.status === 'cancelled';
    return (
      <AppPage {...frame}>
        <StatePanel
          icon={cancelled ? 'calendar' : 'users'}
          tone={cancelled ? 'sunken' : 'brasaTint'}
          title={cancelled ? t('room.cancelledTitle') : t('room.fullTitle')}
          description={cancelled ? t('room.cancelledBody') : t('room.fullBody')}
        />
      </AppPage>
    );
  }
  if (page.status === 'session') {
    return (
      <AppPage {...frame}>
        <RoomSessionView
          room={page.room}
          session={page.session}
          fetchedAt={page.fetchedAt}
          actions={page.actions}
        />
      </AppPage>
    );
  }
  return (
    <AppPage {...frame}>
      <RoomOverview
        room={page.room}
        actions={page.actions}
        onReport={() => {
          moderation.report.open({ type: 'room', id: page.room.id });
        }}
      />
      <ModerationDialogs report={moderation.report} block={moderation.block} />
    </AppPage>
  );
}
