import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { TaskDetail } from '../interfaces/task.interface';
import { TaskFooter } from './task-footer';

export interface ReadingFooterProps {
  task: TaskDetail;
  onStartQuiz: () => void;
}

export function ReadingFooter({ task, onStartQuiz }: ReadingFooterProps) {
  const { t } = useTranslation('task');
  const hint =
    task.status === 'done'
      ? t('reading.reviewInfo')
      : t('reading.quizInfo', { total: task.questions.length, passing: task.passingScore });
  return (
    <TaskFooter hint={hint}>
      <Button className="w-full md:w-[300px] md:max-w-[50%]" onClick={onStartQuiz}>
        {t('reading.start')}
      </Button>
    </TaskFooter>
  );
}
