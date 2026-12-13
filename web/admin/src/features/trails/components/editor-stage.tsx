import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { StatePanel } from '@/shared/ui/state-panel';
import { TextField } from '@/shared/ui/text-field';
import { emptyTask } from '../domain/draft-defaults';
import type { DraftDocument } from '../interfaces/draft.interface';
import { AreaField } from './editor-fields';
import { EditorMaterials } from './editor-materials';
import { EditorRecommendation } from './editor-recommendation';
import { EditorTask } from './editor-task';

export function EditorStage({
  form,
  stage,
  onRemoveStage,
}: {
  form: UseFormReturn<DraftDocument>;
  stage: number;
  onRemoveStage: () => void;
}) {
  const { t } = useTranslation('adminTrails');
  const base = `stages.${stage}` as const;
  const tasks = useFieldArray({ control: form.control, name: `${base}.tasks` });
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <TextField label={t('stageTitle')} {...form.register(`${base}.title`)} />
      <AreaField label={t('stageDescription')} {...form.register(`${base}.description`)} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-t2 font-bold">{t('tasks')}</h2>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            tasks.append(emptyTask());
          }}
        >
          {t('addTask')}
        </Button>
      </div>
      {tasks.fields.length === 0 ? (
        <StatePanel icon="book" title={t('emptyStage')} description={t('emptyStageLead')} />
      ) : (
        tasks.fields.map((field, task) => (
          <EditorTask
            key={field.id}
            form={form}
            stage={stage}
            task={task}
            onRemove={() => {
              tasks.remove(task);
            }}
          />
        ))
      )}
      <EditorMaterials form={form} stage={stage} />
      <EditorRecommendation form={form} stage={stage} />
      <Button variant="dangerSoft" size="sm" className="self-start" onClick={onRemoveStage}>
        {t('removeStage')}
      </Button>
    </div>
  );
}
