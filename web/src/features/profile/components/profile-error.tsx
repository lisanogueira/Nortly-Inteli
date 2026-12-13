import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';

export interface ProfileErrorProps {
  onRetry: () => void;
}

export function ProfileError({ onRetry }: ProfileErrorProps) {
  const { t } = useTranslation('profile');
  return (
    <StatePanel
      icon="offline"
      tone="erroTint"
      title={t('error.title')}
      description={t('error.body')}
      actionLabel={t('error.retry')}
      onAction={onRetry}
    />
  );
}
