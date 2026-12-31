import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatRelativeTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import type { Author, Reply } from '../interfaces/post.interface';
import { AuthorLine } from './author-line';
import { MentorBadge } from './mentor-badge';

export interface ReplyItemProps {
  reply: Reply;
  onLike?: (() => void) | undefined;
  onReport: () => void;
  onBlock: (author: Author) => void;
}

export function ReplyItem({ reply, onLike, onReport, onBlock }: ReplyItemProps) {
  const { t } = useTranslation('community');
  const { author } = reply;
  const time = formatRelativeTime(reply.createdAt);
  const meta = author.isMentor ? t('postPage.mentorAnswer', { time }) : time;
  return (
    <Card
      className={cn(
        'gap-2.5',
        author.isMentor && 'border-[3px] border-solid border-violet p-[25px]',
      )}
    >
      <div className="flex flex-wrap items-center gap-3.5">
        <AuthorLine author={author} meta={meta} />
        <div className="flex flex-wrap items-center gap-2.5 sm:ml-auto">
          {author.isMentor ? <MentorBadge withIcon /> : null}
          {author.isMe ? null : (
            <>
              <Button variant="secondary" size="sm" onClick={onReport}>
                {t('post.report')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onBlock(author);
                }}
              >
                {t('post.block', { name: author.name })}
              </Button>
            </>
          )}
        </div>
      </div>
      <p className="text-[19px] leading-[29px] whitespace-pre-line">{reply.text}</p>
      <button
        type="button"
        aria-pressed={reply.liked}
        aria-label={t(reply.liked ? 'post.likeOn' : 'post.likeOff', { count: reply.likes })}
        disabled={!onLike}
        onClick={onLike}
        className={cn(
          'cursor-pointer self-start border-0 bg-transparent p-0 text-sm disabled:cursor-default',
          reply.liked ? 'font-bold text-teal-deep' : 'text-muted',
        )}
      >
        {t('post.likes', { count: reply.likes })}
      </button>
    </Card>
  );
}
