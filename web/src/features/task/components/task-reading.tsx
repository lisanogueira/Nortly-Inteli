import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { ReadingBody } from '@/shared/ui/reading-body';
import type { TaskDetail } from '../interfaces/task.interface';

export interface TaskReadingProps {
  task: TaskDetail;
}

export function TaskReading({ task }: TaskReadingProps) {
  const { t } = useTranslation('task');
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-[22px]">
      <span className="text-kick font-semibold text-muted">
        {t('reading.kicker', { position: task.position, career: task.careerName })}
      </span>
      <h1 className="text-page font-extrabold tracking-[-0.02em]">{task.title}</h1>
      <div className="flex flex-wrap items-center gap-2.5">
        {task.mentorName ? (
          <Chip tone="violet" icon="shield">
            {t('reading.mentor', { name: task.mentorName })}
          </Chip>
        ) : null}
        <span className="font-mono text-mono text-muted">
          {t('reading.time', { count: task.readingMinutes })}
        </span>
      </div>
      <Card className="gap-0 px-5 py-7 sm:px-10 sm:py-9">
        <ReadingBody paragraphs={task.reading} />
      </Card>
    </div>
  );
}
