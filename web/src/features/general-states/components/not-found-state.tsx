import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { StatePanel } from '@/shared/ui/state-panel';

export interface NotFoundStateProps {
  className?: string;
}

export function NotFoundState({ className }: NotFoundStateProps) {
  const { t } = useTranslation('states');
  return (
    <StatePanel
      icon="trail"
      tone="teal"
      title={t('notFound.title')}
      description={t('notFound.description')}
      {...(className ? { className } : {})}
    >
      <Link to="/" className={buttonVariants()}>
        {t('notFound.action')}
      </Link>
    </StatePanel>
  );
}
