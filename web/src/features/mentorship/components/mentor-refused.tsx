import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';

export interface MentorRefusedProps {
  retryDays: number;
  retryOn: string | null;
  onRetry: () => void;
}

export function MentorRefused({ retryDays, retryOn, onRetry }: MentorRefusedProps) {
  const { t } = useTranslation('mentorship');
  return (
    <Card className="max-w-[820px] gap-3.5">
      <Chip tone="erro" className="self-start">
        {t('refused.chip')}
      </Chip>
      <p role="status" className="text-lead text-ink-2">
        {t('refused.lead')}
      </p>
      <p className="text-sm text-muted">
        {retryOn
          ? t('refused.retryOn', { date: retryOn })
          : t('refused.retryRule', { days: retryDays })}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={retryOn !== null} onClick={onRetry}>
          {t('refused.retry')}
        </Button>
        <Link to="/perfil" className={buttonVariants({ variant: 'secondary' })}>
          {t('refused.close')}
        </Link>
      </div>
    </Card>
  );
}
