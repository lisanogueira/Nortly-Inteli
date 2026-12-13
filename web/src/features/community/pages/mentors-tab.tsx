import { useTranslation } from 'react-i18next';
import { Callout } from '@/shared/ui/callout';
import { StatePanel } from '@/shared/ui/state-panel';
import { FeedSkeleton } from '../components/feed-skeleton';
import { MentorCard } from '../components/mentor-card';
import { useMentorsTab, type MentorsTabState } from '../hooks/use-mentors-tab';

function MentorsBody({ state }: { state: MentorsTabState }) {
  const { t } = useTranslation('community');
  if (state.status === 'loading') return <FeedSkeleton height="h-20" />;
  if (state.status === 'error') {
    return (
      <StatePanel
        icon="offline"
        tone="erroTint"
        title={t('errors.title')}
        description={t('errors.body')}
        actionLabel={t('errors.retry')}
        onAction={state.retry}
      />
    );
  }
  if (state.status === 'empty') {
    return (
      <StatePanel
        icon="shield"
        tone="violetTint"
        title={t('mentors.emptyTitle')}
        description={t('mentors.emptyBody')}
      />
    );
  }
  return (
    <>
      <Callout icon="shield">{t('mentors.intro')}</Callout>
      <ul className="m-0 grid list-none gap-3.5 p-0 2xl:grid-cols-2">
        {state.mentors.map((mentor) => (
          <li key={mentor.id} className="flex">
            <MentorCard mentor={mentor} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function MentorsTab() {
  const state = useMentorsTab();
  return <MentorsBody state={state} />;
}
