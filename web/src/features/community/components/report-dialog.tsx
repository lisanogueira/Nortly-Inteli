import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import { OptionCard } from '@/shared/ui/option-card';
import type { ReportReason, ReportTarget } from '../interfaces/moderation.interface';

const reasons: ReportReason[] = ['spam', 'offensive', 'misinformation', 'inappropriate', 'other'];

export interface ReportDialogProps {
  target: ReportTarget | null;
  reason: ReportReason | undefined;
  error: string | undefined;
  sending: boolean;
  onSelect: (reason: ReportReason) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ReportDialog({
  target,
  reason,
  error,
  sending,
  onSelect,
  onSubmit,
  onClose,
}: ReportDialogProps) {
  const { t } = useTranslation('community');
  if (!target) return null;
  return (
    <Dialog
      open
      title={t(`report.title.${target.type}`)}
      description={t('report.anonymity')}
      onClose={onClose}
    >
      <div role="radiogroup" aria-label={t('report.reasonsLabel')} className="flex flex-col gap-2">
        {reasons.map((item) => (
          <OptionCard
            key={item}
            state={reason === item ? 'selected' : 'idle'}
            onSelect={() => {
              onSelect(item);
            }}
            className="min-h-14 text-body font-bold"
          >
            <span className="flex items-center gap-2.5">
              {reason === item ? <Icon name="check" size={18} className="text-teal-deep" /> : null}
              {t(`report.reasons.${item}`)}
            </span>
          </OptionCard>
        ))}
      </div>
      {error ? (
        <span role="alert" className="flex items-center gap-1.5 text-sm text-erro-deep">
          <Icon name="info" size={16} />
          {error}
        </span>
      ) : null}
      <div className="flex flex-col gap-2 pt-1">
        <Button block loading={sending} onClick={onSubmit}>
          {t('report.submit')}
        </Button>
        <Button variant="ghost" block onClick={onClose}>
          {t('report.cancel')}
        </Button>
      </div>
    </Dialog>
  );
}
