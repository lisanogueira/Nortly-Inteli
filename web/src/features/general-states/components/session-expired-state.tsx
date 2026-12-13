import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { StatePanel } from '@/shared/ui/state-panel';

export interface SessionExpiredStateProps {
  className?: string;
}

export function SessionExpiredState({ className }: SessionExpiredStateProps) {
  const { t } = useTranslation('states');
  return (
    <StatePanel
      icon="lock"
      tone="violetTint"
      title={t('sessionExpired.title')}
      description={t('sessionExpired.description')}
      {...(className ? { className } : {})}
    >
      <Link to="/entrar" className={buttonVariants()}>
        {t('sessionExpired.action')}
      </Link>
    </StatePanel>
  );
}
