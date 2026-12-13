import { useTranslation } from 'react-i18next';
import { Spinner } from '@/shared/ui/spinner';
import { StatePanel } from '@/shared/ui/state-panel';

export interface SubmitErrorPanelProps {
  sending: boolean;
  onResend: () => void;
}

export function SubmitErrorPanel({ sending, onResend }: SubmitErrorPanelProps) {
  const { t } = useTranslation('task');
  if (sending) {
    return (
      <div role="status" className="flex items-center gap-3 text-lead text-ink-2">
        <Spinner className="text-teal-deep" />
        {t('submitError.sending')}
      </div>
    );
  }
  return (
    <StatePanel
      icon="offline"
      tone="erroTint"
      title={t('submitError.title')}
      description={t('submitError.body')}
      actionLabel={t('submitError.resend')}
      onAction={onResend}
    />
  );
}
