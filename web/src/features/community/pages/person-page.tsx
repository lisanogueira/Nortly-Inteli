import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { BackLink } from '../components/back-link';
import { FeedSkeleton } from '../components/feed-skeleton';
import { ModerationDialogs } from '../components/moderation-dialogs';
import { PersonProfileCard } from '../components/person-profile-card';
import { PrivateProfileCard } from '../components/private-profile-card';
import { ProfileStatsCard } from '../components/profile-stats-card';
import { PublicProfileCard } from '../components/public-profile-card';
import { usePersonPage, type PersonPageState } from '../hooks/use-person-page';

export interface PersonPageProps {
  personId: string;
}

function PersonBody({ page }: { page: PersonPageState }) {
  const { t } = useTranslation('community');
  if (page.status === 'loading') return <FeedSkeleton rows={1} height="h-80" />;
  if (page.status === 'error') {
    return (
      <StatePanel
        icon="offline"
        tone="erroTint"
        title={t('errors.title')}
        description={t('errors.body')}
        actionLabel={t('errors.retry')}
        onAction={page.retry}
      />
    );
  }
  if (page.status === 'notFound') {
    return (
      <StatePanel
        icon="user"
        title={t('person.notFoundTitle')}
        description={t('person.notFoundBody')}
      />
    );
  }
  const { profile, moderation } = page;
  if (profile.visibility === 'private') {
    return (
      <PrivateProfileCard
        id={profile.id}
        name={profile.name}
        onBlock={() => {
          moderation.block.open({ id: profile.id, name: profile.name });
        }}
        onReport={() => {
          moderation.report.open({ type: 'member', id: profile.id });
        }}
      />
    );
  }
  if (profile.visibility === 'person') {
    const { person } = profile;
    return (
      <PersonProfileCard
        person={person}
        onBlock={() => {
          moderation.block.open({ id: person.id, name: person.name });
        }}
        onReport={() => {
          moderation.report.open({ type: 'member', id: person.id });
        }}
      />
    );
  }
  const { mentor } = profile;
  return (
    <div className="flex flex-col items-start gap-6 xl:flex-row">
      <PublicProfileCard
        mentor={mentor}
        onBlock={() => {
          moderation.block.open({ id: mentor.id, name: mentor.name });
        }}
        onReport={() => {
          moderation.report.open({ type: 'member', id: mentor.id });
        }}
      />
      <ProfileStatsCard mentor={mentor} />
    </div>
  );
}

export function PersonPage({ personId }: PersonPageProps) {
  const { t } = useTranslation('community');
  const page = usePersonPage(personId);
  return (
    <AppPage
      kicker={page.kicker}
      title={t('person.title')}
      back={<BackLink to="posts" label={t('person.back')} />}
    >
      <PersonBody page={page} />
      <ModerationDialogs report={page.moderation.report} block={page.moderation.block} />
    </AppPage>
  );
}
