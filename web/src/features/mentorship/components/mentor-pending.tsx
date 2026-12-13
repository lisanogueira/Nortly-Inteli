import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { TimelineStep } from '../interfaces/mentorship.interface';
import { ReviewTimeline } from './review-timeline';

export interface MentorPendingProps {
  days: number;
  sentLabel: string;
}

export function MentorPending({ days, sentLabel }: MentorPendingProps) {
  const { t } = useTranslation('mentorship');
  const steps: TimelineStep[] = [
    { title: t('pending.sent'), detail: sentLabel, state: 'done' },
    { title: t('pending.reviewing'), detail: t('pending.reviewingDetail'), state: 'current' },
    { title: t('pending.result'), detail: t('pending.resultDetail'), state: 'todo' },
  ];
  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <Card className="w-full flex-1 gap-3.5">
        <Chip tone="brasa" className="self-start">
          {t('pending.chip')}
        </Chip>
        <p role="status" className="text-lead text-ink-2">
          {t('pending.lead', { days })}
        </p>
        <ReviewTimeline steps={steps} />
        <Link to="/" className={buttonVariants({ variant: 'secondary', className: 'self-start' })}>
          {t('pending.back')}
        </Link>
      </Card>
    </div>
  );
}
