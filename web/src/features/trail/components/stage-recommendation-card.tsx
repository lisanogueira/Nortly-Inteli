import { useTranslation } from 'react-i18next';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { StageRecommendation } from '../interfaces/stage.interface';

export interface StageRecommendationCardProps {
  recommendation: StageRecommendation;
  helpedPending: boolean;
  reportPending: boolean;
  onToggleHelped: () => void;
  onReport: () => void;
}

export function StageRecommendationCard({
  recommendation,
  helpedPending,
  reportPending,
  onToggleHelped,
  onReport,
}: StageRecommendationCardProps) {
  const { t } = useTranslation('trail');
  return (
    <Card className="gap-2.5">
      <div className="flex items-center gap-3">
        <Avatar name={recommendation.mentorName} tone="violet" />
        <div className="flex min-w-0 flex-col">
          <span className="text-lab font-bold">{recommendation.mentorName}</span>
          <span className="text-sm text-muted">
            {t('stageDetails.recommendation.by', { material: recommendation.materialTitle })}
          </span>
        </div>
        <Chip tone="violet" icon="shield" className="ml-auto">
          {t('stageDetails.recommendation.verified')}
        </Chip>
      </div>
      <p className="text-[19px] leading-[29px]">{`“${recommendation.quote}”`}</p>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant={recommendation.helpedByMe ? 'ink' : 'secondary'}
          size="sm"
          aria-pressed={recommendation.helpedByMe}
          disabled={helpedPending}
          onClick={onToggleHelped}
        >
          <Icon name="check" size={18} strokeWidth={2.8} />
          {t('stageDetails.recommendation.helped')}
        </Button>
        <Button
          variant={recommendation.reported ? 'disabled' : 'secondary'}
          size="sm"
          disabled={recommendation.reported || reportPending}
          onClick={onReport}
        >
          {recommendation.reported
            ? t('stageDetails.recommendation.reported')
            : t('stageDetails.recommendation.report')}
        </Button>
        <span className="text-sm text-muted">
          {t('stageDetails.recommendation.helpedCount', { count: recommendation.helpedCount })}
        </span>
      </div>
    </Card>
  );
}
