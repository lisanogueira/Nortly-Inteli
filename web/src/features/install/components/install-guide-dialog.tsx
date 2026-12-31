import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';

const steps = ['first', 'second', 'third'] as const;

export interface InstallGuideDialogProps {
  open: boolean;
  guide: 'ios' | 'android';
  onClose: () => void;
}

export function InstallGuideDialog({ open, guide, onClose }: InstallGuideDialogProps) {
  const { t } = useTranslation('install');
  return (
    <Dialog open={open} title={t('guide.title')} onClose={onClose}>
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3 text-body text-ink">
            <span className="flex size-8 flex-none items-center justify-center rounded-full bg-teal font-extrabold">
              {index + 1}
            </span>
            <span className="pt-1">{t(`guide.${guide}.${step}`)}</span>
          </li>
        ))}
      </ol>
      <p className="m-0 text-sm text-ink-2">{t(`guide.${guide}.note`)}</p>
      <Button block onClick={onClose}>
        {t('guide.close')}
      </Button>
    </Dialog>
  );
}
