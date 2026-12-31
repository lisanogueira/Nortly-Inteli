import { Link } from '@tanstack/react-router';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { Trail } from '../interfaces/trail.interface';
import { TrailPath } from './trail-path';

export interface PathCardProps {
  trail: Trail;
  regionRef: RefObject<HTMLDivElement | null>;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

function PathAction({ trail }: { trail: Trail }) {
  const { t } = useTranslation('trail');
  const current = trail.tasks.find((task) => task.status === 'current');
  if (!current) {
    return (
      <Link to="/trilha/concluida" className={buttonVariants()}>
        {t('path.finished')}
      </Link>
    );
  }
  return (
    <Link
      to="/tarefas/$taskId"
      params={{ taskId: current.id }}
      title={current.title}
      className={buttonVariants({ className: 'max-w-full lg:max-w-[420px]' })}
    >
      <span className="truncate">{t('path.start', { title: current.title })}</span>
    </Link>
  );
}

export function PathCard({
  trail,
  regionRef,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
}: PathCardProps) {
  const { t } = useTranslation('trail');
  const done = trail.tasks.filter((task) => task.status === 'done').length;
  const left = trail.tasks.length - done;
  const summary =
    left > 0
      ? `${t('path.done', { count: done })}, ${t('path.left', { count: left })}`
      : t('path.done', { count: done });
  return (
    <Card padding="none" className="gap-1.5 px-7 pt-6 pb-5" aria-label={t('path.label')}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-none flex-col">
          <h2 className="text-t2 font-extrabold">{t('path.title')}</h2>
          <span className="text-sm text-muted">{summary}</span>
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5 sm:min-w-[440px]">
          <div className="flex min-w-0 flex-1 justify-end">
            <PathAction trail={trail} />
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-11 px-0 disabled:text-control disabled:hover:bg-transparent"
            aria-label={t('path.previous')}
            disabled={!canPrevious}
            onClick={onPrevious}
          >
            <Icon name="back" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-11 px-0 disabled:text-control disabled:hover:bg-transparent"
            aria-label={t('path.next')}
            disabled={!canNext}
            onClick={onNext}
          >
            <Icon name="chevronRight" />
          </Button>
        </div>
      </div>
      <div
        ref={regionRef}
        role="region"
        aria-label={t('path.regionLabel')}
        className="-mx-7 cursor-grab [scrollbar-width:none] overflow-x-auto overflow-y-hidden px-7 select-none data-[dragging=true]:cursor-grabbing"
      >
        <TrailPath
          tasks={trail.tasks}
          nextStage={trail.nextStage}
          totalStages={trail.stage?.total ?? 0}
        />
      </div>
    </Card>
  );
}
