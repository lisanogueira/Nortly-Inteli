import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

export interface IndependenceNoteProps {
  className?: string;
}

export function IndependenceNote({ className }: IndependenceNoteProps) {
  const { t } = useTranslation('legal');
  return (
    <p className={cn('m-0 text-[13px] leading-[19px] text-muted', className)}>
      {t('independence')}{' '}
      <Link to="/termos" className="font-semibold text-ink-2 underline underline-offset-2">
        {t('termsLink')}
      </Link>
    </p>
  );
}
