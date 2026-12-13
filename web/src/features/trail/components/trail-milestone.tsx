import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

export type TrailMilestoneKind = { kind: 'stage'; index: number } | { kind: 'finish' };

export interface TrailMilestoneProps {
  milestone: TrailMilestoneKind;
  left: number;
  top: number;
}

export function TrailMilestone({ milestone, left, top }: TrailMilestoneProps) {
  const { t } = useTranslation('trail');
  const finish = milestone.kind === 'finish';
  const label = finish
    ? t('path.finishLabel')
    : t('path.futureStageLabel', { index: milestone.index });
  return (
    <div
      role="img"
      aria-label={label}
      className="absolute flex w-[160px] flex-col items-center gap-2 text-center"
      style={{ left, top }}
    >
      <span className="box-border flex size-[84px] flex-none items-center justify-center rounded-30 border-[3px] border-dashed border-control bg-sunken text-muted">
        <Icon name={finish ? 'trophy' : 'flag'} size={32} />
      </span>
      <span className="font-display text-t4 font-extrabold text-ink-2">
        {finish ? t('path.finish') : t('path.futureStage', { index: milestone.index })}
      </span>
    </div>
  );
}
