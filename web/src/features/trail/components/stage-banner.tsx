import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { TrailStage } from '../interfaces/trail.interface';

export interface StageBannerProps {
  careerName: string;
  stage: TrailStage;
}

export function StageBanner({ careerName, stage }: StageBannerProps) {
  const { t } = useTranslation('trail');
  const percent = stage.tasksTotal === 0 ? 0 : (stage.tasksDone / stage.tasksTotal) * 100;
  return (
    <section
      aria-label={t('stage.label')}
      className="relative flex flex-none flex-col items-stretch gap-6 overflow-hidden rounded-28 bg-teal px-6 py-6 text-ink sm:px-9 sm:py-[30px] md:flex-row md:items-center md:justify-between md:gap-8"
    >
      <svg
        viewBox="0 0 300 160"
        width="300"
        height="160"
        aria-hidden="true"
        className="absolute top-0 left-[380px] hidden xl:block"
      >
        <circle cx="230" cy="60" r="46" className="fill-violet" />
        <rect x="130" y="76" width="64" height="64" rx="22" className="fill-surface opacity-70" />
        <path d="M30 160a40 40 0 0 1 80 0z" className="fill-brasa" />
      </svg>
      <div className="relative flex min-w-0 flex-col gap-1.5">
        <span className="text-kick font-bold">
          {t('stage.kicker', { career: careerName, index: stage.index, total: stage.total })}
        </span>
        <h2 className="text-t1 font-extrabold">{stage.title}</h2>
        <p className="text-lead">{stage.description}</p>
      </div>
      <div className="relative flex w-full flex-none flex-col gap-2.5 md:w-[300px]">
        <span className="text-right font-mono text-mono">
          {t('stage.tasks', { done: stage.tasksDone, total: stage.tasksTotal })}
        </span>
        <ProgressBar value={percent} label={t('stage.progressLabel')} tone="ink" track="tint" />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link to="/trilha/trocar" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {t('stage.switchTrail')}
          </Link>
          <Link
            to="/etapas/$stageId"
            params={{ stageId: stage.id }}
            className={`${buttonVariants({ variant: 'white', size: 'sm' })} font-bold`}
          >
            {t('stage.details')}
          </Link>
        </div>
      </div>
    </section>
  );
}
