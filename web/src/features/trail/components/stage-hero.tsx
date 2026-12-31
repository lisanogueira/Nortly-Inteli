import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { StageDetails } from '../interfaces/stage.interface';

export interface StageHeroProps {
  stage: StageDetails;
}

export function StageHero({ stage }: StageHeroProps) {
  const { t } = useTranslation('trail');
  const remaining = stage.tasksTotal - stage.tasksDone;
  const percent = stage.tasksTotal === 0 ? 0 : (stage.tasksDone / stage.tasksTotal) * 100;
  return (
    <section className="relative flex flex-none flex-col items-stretch gap-4 rounded-28 bg-teal px-5 py-5 text-ink pop-ink md:gap-6 md:px-9 md:py-[30px] lg:flex-row lg:items-center lg:justify-between lg:gap-8">
      <div className="relative flex min-w-0 flex-col gap-1">
        <span className="text-kick font-bold">
          {t('stageDetails.hero.kicker', { career: stage.careerName, index: stage.index })}
        </span>
        <h2 className="font-display text-[26px] leading-tight font-black tracking-[-0.02em] md:text-t1">
          {stage.title}
        </h2>
        <p className="hidden text-lead md:block">
          {remaining > 0
            ? t('stageDetails.hero.remaining', { count: remaining })
            : t('stageDetails.hero.finished')}
        </p>
      </div>
      <div className="relative flex w-full flex-none flex-col gap-2.5 lg:w-[320px]">
        <div className="flex justify-between font-mono text-mono">
          <span>
            {t('stageDetails.hero.tasks', { done: stage.tasksDone, total: stage.tasksTotal })}
          </span>
          <span>{t('stageDetails.hero.xp', { xp: formatNumber(stage.xpSoFar) })}</span>
        </div>
        <ProgressBar
          value={percent}
          label={t('stageDetails.hero.progressLabel')}
          tone="ink"
          track="tint"
        />
      </div>
    </section>
  );
}
