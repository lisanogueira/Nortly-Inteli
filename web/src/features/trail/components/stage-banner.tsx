import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AxisArt, type AxisArtKind } from '@/features/marketing';
import { buttonVariants } from '@/shared/ui/button-variants';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { TrailStage } from '../interfaces/trail.interface';

export interface StageBannerProps {
  careerId: string;
  careerName: string;
  stage: TrailStage;
}

function axisKind(careerId: string): AxisArtKind {
  if (careerId.includes('perfil')) return 'perfil';
  if (careerId.includes('projeto')) return 'projeto';
  return 'prova';
}

export function StageBanner({ careerId, careerName, stage }: StageBannerProps) {
  const { t } = useTranslation('trail');
  const percent = stage.tasksTotal === 0 ? 0 : (stage.tasksDone / stage.tasksTotal) * 100;
  return (
    <section
      aria-label={t('stage.label')}
      className="relative flex flex-none flex-col items-stretch gap-6 rounded-28 bg-teal px-6 py-6 text-ink pop-ink sm:px-9 sm:py-[30px] lg:flex-row lg:items-center lg:justify-between lg:gap-8"
    >
      <div className="flex min-w-0 items-center gap-6">
        <div
          aria-hidden="true"
          className="hidden size-[104px] flex-none -rotate-6 items-center justify-center rounded-[26px] bg-surface p-2 outline-ink lg:flex"
        >
          <AxisArt kind={axisKind(careerId)} className="w-full" />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-kick font-bold">
            {t('stage.kicker', { career: careerName, index: stage.index, total: stage.total })}
          </span>
          <h2 className="font-display text-[26px] leading-tight font-black tracking-[-0.02em] break-words sm:text-t1">
            {stage.title}
          </h2>
          <p className="text-lead">{stage.description}</p>
        </div>
      </div>
      <div className="relative flex w-full flex-none flex-col gap-2.5 lg:w-[300px]">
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
