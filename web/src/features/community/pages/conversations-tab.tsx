import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';
import { CommunityRail } from '../components/community-rail';
import { ComposerCard } from '../components/composer-card';
import { FeedSkeleton } from '../components/feed-skeleton';
import { PostCard } from '../components/post-card';
import { useCommunityRail } from '../hooks/use-community-rail';
import { useFeed, type FeedState } from '../hooks/use-feed';

function FeedBody({ feed }: { feed: FeedState }) {
  const { t } = useTranslation('community');
  if (feed.status === 'loading') return <FeedSkeleton />;
  if (feed.status === 'error') {
    return (
      <StatePanel
        icon="offline"
        tone="erroTint"
        title={t('errors.title')}
        description={t('errors.body')}
        actionLabel={t('errors.retry')}
        onAction={feed.retry}
      />
    );
  }
  if (feed.status === 'empty') {
    return (
      <StatePanel
        icon="chat"
        tone="violetTint"
        title={t('feed.emptyTitle')}
        description={t('feed.emptyBody')}
      />
    );
  }
  return (
    <>
      {feed.posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </>
  );
}

export function ConversationsTab() {
  const { t } = useTranslation('community');
  const feed = useFeed();
  const rail = useCommunityRail();
  return (
    <div className="flex flex-col items-start gap-6 xl:flex-row">
      <section
        aria-label={t('feed.today')}
        className="flex min-w-0 flex-1 flex-col gap-3 self-stretch md:gap-4"
      >
        <ComposerCard
          label={t('feed.composerLabel')}
          placeholder={t('feed.composerPlaceholder')}
          hint={t('feed.composerHint')}
          submitLabel={t('feed.publish')}
          rows={2}
          field={feed.composer.field}
          error={feed.composer.error}
          submitting={feed.composer.submitting}
          onSubmit={feed.composer.submit}
        />
        <FeedBody feed={feed} />
      </section>
      <CommunityRail liveRoom={rail.liveRoom} />
    </div>
  );
}
