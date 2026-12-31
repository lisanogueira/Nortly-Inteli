import { useTranslation } from 'react-i18next';
import { StickerCard, unlockedSticker } from '@/features/album';
import { cn } from '@/shared/lib/cn';
import { formatRelativeTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { useCareerNames } from '../hooks/use-career-names';
import type { Post } from '../interfaces/post.interface';
import { AuthorLine } from './author-line';
import { MentorBadge } from './mentor-badge';

const titleMaxLength = 160;

export interface PostDetailCardProps {
  post: Post;
  onLike: () => void;
  onReport: () => void;
}

export function PostDetailCard({ post, onLike, onReport }: PostDetailCardProps) {
  const { t } = useTranslation('community');
  const { tagName } = useCareerNames();
  const meta = t('postPage.meta', {
    time: formatRelativeTime(post.createdAt),
    tag: tagName(post.tag),
  });
  const asTitle = post.text.length <= titleMaxLength;
  return (
    <Card className="gap-3">
      <div className="flex flex-wrap items-center gap-3.5">
        <AuthorLine author={post.author} meta={meta} />
        <div className="flex flex-wrap items-center gap-2.5 sm:ml-auto">
          {post.author.isMentor ? <MentorBadge withIcon /> : null}
          {post.author.isMe ? null : (
            <Button variant="secondary" size="sm" onClick={onReport}>
              {t('post.report')}
            </Button>
          )}
        </div>
      </div>
      <h2
        className={cn(
          'whitespace-pre-line',
          asTitle ? 'font-display text-[30px] leading-9 font-extrabold' : 'text-lead',
        )}
      >
        {post.text}
      </h2>
      {post.sticker ? (
        <StickerCard
          sticker={unlockedSticker(post.sticker)}
          size="lg"
          interactive
          className="w-[min(280px,70vw)] self-start"
        />
      ) : null}
      <div className="flex items-center gap-2.5">
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={post.liked}
          aria-label={t(post.liked ? 'post.helpedOn' : 'post.helpedOff', { count: post.likes })}
          className={cn(post.liked && 'bg-teal-tint text-teal-deep hover:bg-teal-tint')}
          onClick={onLike}
        >
          <Icon name="check" size={18} strokeWidth={2.8} />
          {t('post.helped', { count: post.likes })}
        </Button>
        <span className="text-sm text-muted">{t('post.replies', { count: post.replyCount })}</span>
      </div>
    </Card>
  );
}
