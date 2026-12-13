import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import type { StageTask } from '../interfaces/stage.interface';
import { StageTaskRow } from './stage-task-row';

export interface StageTasksCardProps {
  tasks: StageTask[];
}

export function StageTasksCard({ tasks }: StageTasksCardProps) {
  const { t } = useTranslation('trail');
  return (
    <Card className="w-full gap-1.5 xl:w-[430px]">
      <h2 className="mb-1.5 text-t2 font-extrabold">{t('stageDetails.tasks.title')}</h2>
      {tasks.length === 0 ? (
        <p className="text-sm text-muted">{t('stageDetails.tasks.empty')}</p>
      ) : (
        <div className="flex flex-col">
          {tasks.map((task) => (
            <StageTaskRow key={task.id} task={task} />
          ))}
        </div>
      )}
    </Card>
  );
}
