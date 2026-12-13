import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { StatePanel } from '@/shared/ui/state-panel';
import { TaskShell } from '../components/task-shell';
import { TaskSkeleton } from '../components/task-skeleton';
import { useTaskPage } from '../hooks/use-task-page';
import { TaskFlow } from './task-flow';

export interface TaskPageProps {
  taskId: string;
}

export function TaskPage({ taskId }: TaskPageProps) {
  const { t } = useTranslation('task');
  const page = useTaskPage(taskId);

  if (page.status === 'loading') {
    return (
      <TaskShell progressPercent={0} xp={null}>
        <TaskSkeleton />
      </TaskShell>
    );
  }
  if (page.status === 'error') {
    return (
      <TaskShell progressPercent={0} xp={null}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
        />
      </TaskShell>
    );
  }
  if (page.status === 'notFound') return <Navigate to="/" replace />;
  if (page.status === 'locked') {
    return (
      <TaskShell progressPercent={0} xp={null}>
        <StatePanel icon="lock" title={t('locked.title')} description={t('locked.body')}>
          <Link to="/" className={buttonVariants({ variant: 'secondary' })}>
            {t('locked.back')}
          </Link>
        </StatePanel>
      </TaskShell>
    );
  }
  return <TaskFlow key={page.task.id} task={page.task} />;
}
