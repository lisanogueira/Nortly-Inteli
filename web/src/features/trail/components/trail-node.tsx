import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { TrailTask } from '../interfaces/trail.interface';

export interface TrailNodeProps {
  task: TrailTask;
  left: number;
  top: number;
}

const wrapperClass =
  'absolute flex w-[200px] flex-col items-center gap-2 text-center text-ink no-underline';

export function NodeBadge({ task, compact = false }: { task: TrailTask; compact?: boolean }) {
  if (task.status === 'current') {
    return (
      <span
        className={cn(
          'flex flex-none animate-halo items-center justify-center bg-teal text-ink shadow-ledge-teal-lg',
          compact ? 'size-[84px] rounded-30' : 'size-[104px] rounded-36',
        )}
      >
        <Icon name="play" size={compact ? 36 : 44} className="fill-current" />
      </span>
    );
  }
  if (task.status === 'done') {
    return (
      <span
        className={cn(
          'box-border flex flex-none items-center justify-center border-[3px] border-solid border-teal bg-teal-tint text-teal-deep',
          compact ? 'size-[72px] rounded-26' : 'size-[84px] rounded-30',
        )}
      >
        <Icon name="check" size={38} strokeWidth={2.8} />
      </span>
    );
  }
  return (
    <span
      className={cn(
        'box-border flex flex-none items-center justify-center border-[3px] border-dashed border-control bg-sunken text-muted',
        compact ? 'size-[72px] rounded-26' : 'size-[84px] rounded-30',
      )}
    >
      <Icon name="lock" size={32} />
    </span>
  );
}

function NodeLabel({ task }: { task: TrailTask }) {
  const { t } = useTranslation('trail');
  const current = task.status === 'current';
  const meta = current
    ? t('node.currentMeta', { minutes: task.minutes, xp: task.xp })
    : t('node.xp', { xp: task.xp });
  return (
    <>
      {current ? <Chip tone="brasa">{t('path.nextStep')}</Chip> : null}
      <span
        title={task.title}
        className={
          current
            ? 'line-clamp-2 font-display text-[21px] leading-[25px] font-extrabold'
            : task.status === 'locked'
              ? 'line-clamp-2 font-display text-t4 font-extrabold text-ink-2'
              : 'line-clamp-2 font-display text-t4 font-extrabold'
        }
      >
        {task.title}
      </span>
      <span className="font-mono text-mono text-muted">
        {meta}
        {task.failedLastAttempt ? (
          <span className="text-brasa-deep">{` · ${t('node.retry')}`}</span>
        ) : null}
      </span>
    </>
  );
}

export function TrailNode({ task, left, top }: TrailNodeProps) {
  const { t } = useTranslation('trail');
  const style = { left, top };
  if (task.status === 'locked') {
    return (
      <div
        className={wrapperClass}
        style={style}
        role="img"
        aria-label={t('node.locked', { title: task.title })}
      >
        <NodeBadge task={task} />
        <NodeLabel task={task} />
      </div>
    );
  }
  return (
    <Link
      to="/tarefas/$taskId"
      params={{ taskId: task.id }}
      className={wrapperClass}
      style={style}
      data-current={task.status === 'current' || undefined}
      aria-label={t(task.status === 'done' ? 'node.done' : 'node.current', { title: task.title })}
    >
      <NodeBadge task={task} />
      <NodeLabel task={task} />
    </Link>
  );
}
