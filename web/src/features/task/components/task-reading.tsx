import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { TaskDetail } from '../interfaces/task.interface';

export interface TaskReadingProps {
  task: TaskDetail;
}

export function TaskReading({ task }: TaskReadingProps) {
  const { t } = useTranslation('task');
  return (
    <>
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
      <Card className="gap-4">
        {task.reading.map((paragraph) => (
          <p key={paragraph} className="text-lead text-ink-2">
            {paragraph}
          </p>
        ))}
      </Card>
    </>
  );
}
