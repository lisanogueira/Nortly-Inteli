import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { IconTile } from '@/shared/ui/icon-tile';
import type { StageTask } from '../interfaces/stage.interface';

export interface StageTaskRowProps {
  task: StageTask;
}

const rowClass =
  'flex min-h-[68px] items-center gap-4 border-t border-solid border-line py-2 text-ink no-underline first:border-t-0';

function TaskIcon({ status }: { status: StageTask['status'] }) {
  if (status === 'done') {
    return <IconTile icon="check" tone="tealTint" iconSize={26} />;
  }
  if (status === 'current') {
    return (
      <span className="flex size-12 flex-none items-center justify-center rounded-16 bg-teal text-ink">
        <Icon name="play" size={24} className="fill-current" />
      </span>
    );
  }
  return <IconTile icon="lock" tone="sunken" iconSize={22} className="text-muted" />;
}

export function StageTaskRow({ task }: StageTaskRowProps) {
  const { t } = useTranslation('trail');
  const locked = task.status === 'locked';
  const detail = locked
    ? t('stageDetails.tasks.locked')
    : task.status === 'current'
      ? t('stageDetails.tasks.xpMinutes', { xp: task.xp, minutes: task.minutes })
      : t('stageDetails.tasks.xp', { xp: task.xp });
  const content = (
    <>
      <TaskIcon status={task.status} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={locked ? 'text-lab font-bold text-ink-2' : 'text-lab font-bold'}>
          {task.title}
        </span>
        <span className="text-sm text-muted">{detail}</span>
      </span>
      {task.status === 'current' ? (
        <Chip tone="brasa">{t('stageDetails.tasks.current')}</Chip>
      ) : null}
    </>
  );
  if (locked) return <div className={rowClass}>{content}</div>;
  return (
    <Link to="/tarefas/$taskId" params={{ taskId: task.id }} className={rowClass}>
      {content}
    </Link>
  );
}
