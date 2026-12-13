import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { BackLink } from '../components/back-link';
import { ComposerCard } from '../components/composer-card';
import { FeedSkeleton } from '../components/feed-skeleton';
import { ModerationDialogs } from '../components/moderation-dialogs';
import { PostDetailCard } from '../components/post-detail-card';
import { RemovedPostCard } from '../components/removed-post-card';
import { ReplyList } from '../components/reply-list';
import { usePostPage, type PostPageState } from '../hooks/use-post-page';

export interface PostPageProps {
  postId: string;
}

function PostBody({ page }: { page: PostPageState }) {
  const { t } = useTranslation('community');
  const replyHandlers = {
    onReport: (reply: { id: string }) => {
      page.moderation.report.open({ type: 'reply', id: reply.id });
    },
    onBlock: (author: { id: string; name: string }) => {
      page.moderation.block.open({ id: author.id, name: author.name });
    },
  };
  if (page.status === 'loading') return <FeedSkeleton rows={2} />;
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
        icon="info"
        title={t('postPage.notFoundTitle')}
        description={t('postPage.notFoundBody')}
      />
    );
  }
  if (page.status === 'hidden') {
    return (
      <StatePanel
        icon="eye"
        tone="violetTint"
        title={t('postPage.hiddenTitle')}
        description={t('postPage.hiddenBody')}
      />
    );
  }
  if (page.status === 'removed') {
    return (
      <>
        <RemovedPostCard />
        <ReplyList replies={page.replies} {...replyHandlers} />
      </>
    );
  }
  return (
    <>
      <PostDetailCard
        post={page.post}
        onLike={page.like}
        onReport={() => {
          page.moderation.report.open({ type: 'post', id: page.post.id });
        }}
      />
      <ReplyList replies={page.replies} onLike={page.likeReply} {...replyHandlers} />
      <ComposerCard
        label={t('reply.label')}
        placeholder={t('reply.placeholder')}
        hint={t('feed.composerHint')}
        submitLabel={t('reply.submit')}
        rows={2}
        field={page.composer.field}
        error={page.composer.error}
        submitting={page.composer.submitting}
        onSubmit={page.composer.submit}
      />
    </>
  );
}

export function PostPage({ postId }: PostPageProps) {
  const { t } = useTranslation('community');
  const page = usePostPage(postId);
  return (
    <AppPage
      kicker={page.kicker}
      title={t('postPage.title')}
      back={<BackLink to="posts" label={t('postPage.back')} />}
    >
      <PostBody page={page} />
      <ModerationDialogs report={page.moderation.report} block={page.moderation.block} />
    </AppPage>
  );
}
