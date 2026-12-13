import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';

export interface OfflineStateProps {
  description?: string;
  className?: string;
  onRetry: () => void;
}

export function OfflineState({ description, className, onRetry }: OfflineStateProps) {
  const { t } = useTranslation('states');
  return (
    <StatePanel
      icon="offline"
      tone="erroTint"
      title={t('offline.title')}
      description={description ?? t('offline.description')}
      actionLabel={t('offline.action')}
      onAction={onRetry}
      {...(className ? { className } : {})}
    />
  );
}
