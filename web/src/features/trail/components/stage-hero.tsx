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
    <section className="relative flex flex-none flex-col items-stretch gap-6 overflow-hidden rounded-28 bg-teal px-6 py-6 text-ink sm:px-9 sm:py-[30px] md:flex-row md:items-center md:justify-between md:gap-8">
      <svg
        viewBox="0 0 220 140"
        width="220"
        height="140"
        aria-hidden="true"
        className="absolute top-0 left-[560px] hidden xl:block"
      >
        <circle cx="150" cy="60" r="46" className="fill-violet" />
        <rect x="60" y="70" width="64" height="64" rx="22" className="fill-surface opacity-70" />
      </svg>
      <div className="relative flex min-w-0 flex-col gap-1">
        <span className="text-kick font-bold">
          {t('stageDetails.hero.kicker', { career: stage.careerName, index: stage.index })}
        </span>
        <h2 className="text-t1 font-extrabold">{stage.title}</h2>
        <p className="text-lead">
          {remaining > 0
            ? t('stageDetails.hero.remaining', { count: remaining })
            : t('stageDetails.hero.finished')}
        </p>
      </div>
      <div className="relative flex w-full flex-none flex-col gap-2.5 md:w-[320px]">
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
