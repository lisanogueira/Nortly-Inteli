import { useTranslation } from 'react-i18next';
import { QuizFooter } from '../components/quiz-footer';
import { QuizPanel } from '../components/quiz-panel';
import { QuizResultPanel } from '../components/quiz-result';
import { ReadingFooter } from '../components/reading-footer';
import { SubmitErrorPanel } from '../components/submit-error-panel';
import { TaskReading } from '../components/task-reading';
import { TaskShell } from '../components/task-shell';
import type { TaskDetail } from '../interfaces/task.interface';
import { useTaskView } from '../hooks/use-task-page';

export interface TaskFlowProps {
  task: TaskDetail;
}

export function TaskFlow({ task }: TaskFlowProps) {
  const { t } = useTranslation('task');
  const view = useTaskView(task);
  const xp = task.status === 'done' ? null : task.xp;

  if (view.kind === 'reading') {
    return (
      <TaskShell
        progressPercent={null}
        xp={xp}
        footer={<ReadingFooter task={task} onStartQuiz={view.startQuiz} />}
      >
        <TaskReading task={task} />
      </TaskShell>
    );
  }
  if (view.kind === 'submitError') {
    return (
      <TaskShell progressPercent={100} xp={xp}>
        <SubmitErrorPanel sending={view.sending} onResend={view.resend} />
      </TaskShell>
    );
  }
  if (view.kind === 'result') {
    return (
      <TaskShell progressPercent={100} xp={xp} exitLabel={t('shell.close')}>
        <QuizResultPanel result={view.result} onRetry={view.retry} onReread={view.reread} />
      </TaskShell>
    );
  }
  return (
    <TaskShell
      progressPercent={view.progressPercent}
      xp={xp}
      footer={
        <QuizFooter
          hasSelection={view.selectedOptionId !== null}
          checked={view.check !== null}
          checking={view.checking}
          isLast={view.isLast}
          onVerify={view.verify}
          onAdvance={view.advance}
        />
      }
    >
      <QuizPanel
        taskTitle={task.title}
        question={view.question}
        index={view.index}
        total={view.total}
        selectedOptionId={view.selectedOptionId}
        check={view.check}
        checkFailed={view.checkFailed}
        onSelect={view.select}
      />
    </TaskShell>
  );
}
