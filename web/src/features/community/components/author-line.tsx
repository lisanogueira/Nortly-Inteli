import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { Author } from '../interfaces/post.interface';
import { AuthorAvatar } from './author-avatar';

export interface AuthorLineProps {
  author: Author;
  meta: string;
}

export function AuthorLine({ author, meta }: AuthorLineProps) {
  const { t } = useTranslation('community');
  const name = author.isMe ? t('you') : author.name;
  const content = (
    <>
      <AuthorAvatar
        id={author.id}
        name={author.name}
        isMentor={author.isMentor}
        isMe={author.isMe}
        avatarUrl={author.avatarUrl}
      />
      <span className="flex min-w-0 flex-col">
        <span className="text-lab font-bold text-ink">{name}</span>
        <span className="text-sm text-muted">{meta}</span>
      </span>
    </>
  );
  if (author.isMe) return <div className="flex min-w-0 items-center gap-3.5">{content}</div>;
  return (
    <Link
      to="/pessoas/$personId"
      params={{ personId: author.id }}
      aria-label={t('post.profile', { name })}
      className="flex min-w-0 items-center gap-3.5 rounded-16 no-underline"
    >
      {content}
    </Link>
  );
}
