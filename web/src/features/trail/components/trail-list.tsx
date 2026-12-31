import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';
import type { Trail, TrailTask } from '../interfaces/trail.interface';
import { NodeBadge } from './trail-node';

const stepHeight = 128;
const nearX = 20;
const farX = 80;

interface Step {
  key: string;
  task: TrailTask | null;
  icon: IconName;
  title: string;
  detail: string;
}

function sideX(index: number): number {
  return index % 2 === 0 ? nearX : farX;
}

function useSteps(trail: Trail): Step[] {
  const { t } = useTranslation('trail');
  const total = trail.stage?.total ?? 0;
  const steps: Step[] = trail.tasks.map((task) => {
    const meta =
      task.status === 'current'
        ? t('node.currentMeta', { minutes: task.minutes, xp: task.xp })
        : t('node.xp', { xp: task.xp });
    return {
      key: task.id,
      task,
      icon: 'lock',
      title: task.title,
      detail: task.failedLastAttempt ? `${meta} · ${t('node.retry')}` : meta,
    };
  });
  if (trail.nextStage) {
    for (let index = trail.nextStage.index; index <= total; index += 1) {
      steps.push({
        key: `stage-${String(index)}`,
        task: null,
        icon: 'flag',
        title: t('path.nextStage', { index }),
        detail: t('path.nextStageOpens', { previous: index - 1 }),
      });
    }
  }
  return [
    ...steps,
    { key: 'finish', task: null, icon: 'trophy', title: t('path.finish'), detail: '' },
  ];
}

function StepBody({ step, index }: { step: Step; index: number }) {
  const left = index % 2 === 0;
  const muted = step.task === null || step.task.status === 'locked';
  return (
    <>
      <span
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${String(sideX(index))}%` }}
      >
        {step.task ? (
          <NodeBadge task={step.task} compact />
        ) : (
          <span className="box-border flex size-[72px] items-center justify-center rounded-26 border-[3px] border-dashed border-control bg-sunken text-muted">
            <Icon name={step.icon} size={28} />
          </span>
        )}
      </span>
      <span
        className={cn(
          'absolute top-1/2 flex -translate-y-1/2 flex-col gap-0.5',
          left ? 'right-0 left-[calc(20%+62px)]' : 'right-[calc(20%+62px)] left-0 text-right',
        )}
      >
        <span className={cn('text-t4 leading-tight font-extrabold', muted ? 'text-ink-2' : '')}>
          {step.title}
        </span>
        {step.detail ? <span className="text-sm text-muted">{step.detail}</span> : null}
      </span>
    </>
  );
}

function StepRow({ step, children }: { step: Step; children: ReactNode }) {
  const { t } = useTranslation('trail');
  const { task } = step;
  if (!task || task.status === 'locked') {
    return <div className="absolute inset-0">{children}</div>;
  }
  return (
    <Link
      to="/tarefas/$taskId"
      params={{ taskId: task.id }}
      aria-label={t(task.status === 'done' ? 'node.done' : 'node.current', { title: task.title })}
      className="absolute inset-0 text-ink no-underline"
    >
      {children}
    </Link>
  );
}

export function TrailList({ trail }: { trail: Trail }) {
  const { t } = useTranslation('trail');
  const steps = useSteps(trail);
  const height = steps.length * stepHeight;
  return (
    <section aria-label={t('path.label')} className="flex flex-col gap-1">
      <h2 className="text-t3 font-extrabold">{t('path.title')}</h2>
      <div className="relative" style={{ height }}>
        <svg
          viewBox={`0 0 100 ${String(height)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full"
        >
          {steps.slice(1).map((step, index) => {
            const y = (index + 0.5) * stepHeight;
            const middle = y + stepHeight / 2;
            const from = sideX(index);
            const to = sideX(index + 1);
            const open = step.task !== null && step.task.status !== 'locked';
            return (
              <path
                key={step.key}
                d={`M${String(from)} ${String(y)} C${String(from)} ${String(middle)} ${String(to)} ${String(middle)} ${String(to)} ${String(y + stepHeight)}`}
                fill="none"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                strokeWidth={open ? 7 : 5}
                strokeDasharray={open ? undefined : '1 13'}
                className={open ? 'stroke-teal' : 'stroke-control'}
              />
            );
          })}
        </svg>
        <ol className="m-0 list-none p-0">
          {steps.map((step, index) => (
            <li
              key={step.key}
              className="absolute inset-x-0"
              style={{ top: index * stepHeight, height: stepHeight }}
            >
              <StepRow step={step}>
                <StepBody step={step} index={index} />
              </StepRow>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
