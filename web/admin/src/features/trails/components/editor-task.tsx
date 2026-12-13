import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { emptyQuestion } from '../domain/draft-defaults';
import { toNullableText, toNumber } from '../domain/form-values';
import type { DraftDocument } from '../interfaces/draft.interface';
import { EditorQuestion } from './editor-question';
import { AreaField } from './editor-fields';
import { StringListEditor } from './editor-string-list';

export function EditorTask({
  form,
  stage,
  task,
  onRemove,
}: {
  form: UseFormReturn<DraftDocument>;
  stage: number;
  task: number;
  onRemove: () => void;
}) {
  const { t } = useTranslation('adminTrails');
  const base = `stages.${stage}.tasks.${task}` as const;
  const questions = useFieldArray({ control: form.control, name: `${base}.questions` });
  return (
    <section className="flex flex-col gap-4 rounded-20 bg-sunken p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-t3 font-bold">{t('taskNumber', { number: task + 1 })}</h3>
        <Button variant="ghost" size="sm" onClick={onRemove}>
          {t('removeTask')}
        </Button>
      </div>
      <TextField label={t('taskTitle')} {...form.register(`${base}.title`)} />
      <TextField label={t('topic')} {...form.register(`${base}.topic`)} />
      <AreaField label={t('headline')} {...form.register(`${base}.headline`)} />
      <div className="grid gap-4 md:grid-cols-3">
        <TextField
          label={t('xp')}
          hint={t('xpHint')}
          type="number"
          {...form.register(`${base}.xp`, { setValueAs: toNumber })}
        />
        <TextField
          label={t('minutes')}
          type="number"
          {...form.register(`${base}.minutes`, { setValueAs: toNumber })}
        />
        <TextField
          label={t('readingMinutes')}
          type="number"
          {...form.register(`${base}.readingMinutes`, { setValueAs: toNumber })}
        />
      </div>
      <TextField
        label={t('taskMentor')}
        {...form.register(`${base}.mentorId`, { setValueAs: toNullableText })}
      />
      <StringListEditor
        form={form}
        name={`${base}.reading`}
        label={t('reading')}
        addLabel={t('addParagraph')}
        multiline
      />
      <h4 className="font-bold">{t('quiz')}</h4>
      <p className="text-sm text-muted">{t('quizHint')}</p>
      {questions.fields.map((field, question) => (
        <div key={field.id} className="flex flex-col gap-2">
          <EditorQuestion form={form} stage={stage} task={task} question={question} />
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              questions.remove(question);
            }}
          >
            {t('removeQuestion')}
          </Button>
        </div>
      ))}
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => {
          questions.append(emptyQuestion());
        }}
      >
        {t('addQuestion')}
      </Button>
    </section>
  );
}
