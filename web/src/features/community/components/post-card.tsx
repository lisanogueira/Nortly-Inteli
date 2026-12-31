import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { StickerCard, unlockedSticker } from '@/features/album';
import { formatRelativeTime } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import type { Post } from '../interfaces/post.interface';
import { AuthorLine } from './author-line';
import { MentorBadge } from './mentor-badge';

export interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  const { t } = useTranslation('community');
  return (
    <Card className="relative gap-2.5 hover:bg-sunken">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <div className="relative z-10 min-w-0">
          <AuthorLine author={post.author} meta={formatRelativeTime(post.createdAt)} />
        </div>
        {post.author.isMentor ? <MentorBadge className="sm:ml-auto" /> : null}
      </div>
      <p className="text-body whitespace-pre-line md:text-lead">{post.text}</p>
      {post.sticker ? (
        <StickerCard sticker={unlockedSticker(post.sticker)} className="w-[130px] md:w-[150px]" />
      ) : null}
      <div className="flex items-center gap-3 text-sm font-bold text-ink-2">
        <Link
          to="/comunidade/$postId"
          params={{ postId: post.id }}
          aria-label={t('post.open', { name: post.author.name })}
          className="text-ink-2 no-underline after:absolute after:inset-0 after:rounded-28 after:content-['']"
        >
          {t('post.replies', { count: post.replyCount })}
        </Link>
        {post.likes > 0 ? <span>{t('post.helped', { count: post.likes })}</span> : null}
      </div>
    </Card>
  );
}
