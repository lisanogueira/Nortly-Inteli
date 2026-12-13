import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { TimelineStep } from '../interfaces/mentorship.interface';
import { ReviewTimeline } from './review-timeline';

export interface TrailReviewProps {
  days: number;
  sentLabel: string;
}

export function TrailReview({ days, sentLabel }: TrailReviewProps) {
  const { t } = useTranslation('mentorship');
  const steps: TimelineStep[] = [
    { title: t('trail.review.sent'), detail: sentLabel, state: 'done' },
    { title: t('trail.review.team'), detail: t('trail.review.teamDetail'), state: 'current' },
    { title: t('trail.review.publish'), detail: t('trail.review.publishDetail'), state: 'todo' },
  ];
  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <Card className="w-full flex-1 gap-3.5">
        <Chip tone="brasa" className="self-start">
          {t('trail.review.chip')}
        </Chip>
        <h2 role="status" className="text-t2 font-extrabold">
          {t('trail.review.title')}
        </h2>
        <p className="text-lead text-ink-2">{t('trail.review.lead', { days })}</p>
        <ReviewTimeline steps={steps} />
      </Card>
    </div>
  );
}
