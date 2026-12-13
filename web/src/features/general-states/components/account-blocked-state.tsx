import { useTranslation } from 'react-i18next';
import { formatDate } from '@/shared/lib/format';
import { StatePanel } from '@/shared/ui/state-panel';

export interface AccountBlockedStateProps {
  reason: 'suspended' | 'banned';
  until: string | null;
}

export function AccountBlockedState({ reason, until }: AccountBlockedStateProps) {
  const { t } = useTranslation('states');
  const description =
    reason === 'suspended' && until
      ? t('accountBlocked.suspendedUntil', { date: formatDate(until) })
      : t(`accountBlocked.${reason}`);
  return (
    <StatePanel
      icon="lock"
      tone="violetTint"
      title={t(`accountBlocked.${reason}Title`)}
      description={description}
    />
  );
}
