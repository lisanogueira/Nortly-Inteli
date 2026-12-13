import { useTranslation } from 'react-i18next';
import type { Author, Reply } from '../interfaces/post.interface';
import { ReplyItem } from './reply-item';

export interface ReplyListProps {
  replies: Reply[];
  onLike?: ((replyId: string) => void) | undefined;
  onReport: (reply: Reply) => void;
  onBlock: (author: Author) => void;
}

export function ReplyList({ replies, onLike, onReport, onBlock }: ReplyListProps) {
  const { t } = useTranslation('community');
  if (replies.length === 0) {
    return <p className="px-2 text-body text-muted">{t('postPage.noReplies')}</p>;
  }
  return (
    <>
      {replies.map((reply) => (
        <ReplyItem
          key={reply.id}
          reply={reply}
          onLike={
            onLike
              ? () => {
                  onLike(reply.id);
                }
              : undefined
          }
          onReport={() => {
            onReport(reply);
          }}
          onBlock={onBlock}
        />
      ))}
    </>
  );
}
