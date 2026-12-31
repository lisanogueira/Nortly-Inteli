import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { ReadingBody } from '@/shared/ui/reading-body';
import type { TaskDetail } from '../interfaces/task.interface';

export interface TaskReadingProps {
  task: TaskDetail;
}

export function TaskReading({ task }: TaskReadingProps) {
  const { t } = useTranslation('task');
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-3 md:gap-[22px]">
      <span className="hidden text-kick font-semibold text-muted md:block">
        {t('reading.kicker', { position: task.position, career: task.careerName })}
      </span>
      <h1 className="text-[30px] leading-[34px] font-extrabold tracking-[-0.02em] text-balance md:text-page">
        {task.title}
      </h1>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-sm text-muted md:font-mono md:text-mono">
          {t('reading.time', { count: task.readingMinutes })}
          <span className="md:hidden">
            {` · ${t('reading.goal', { total: task.questions.length, passing: task.passingScore })}`}
          </span>
        </span>
      </div>
      <Card className="gap-0 px-5 py-5 sm:px-10 sm:py-9">
        <ReadingBody paragraphs={task.reading} />
      </Card>
    </div>
  );
}
