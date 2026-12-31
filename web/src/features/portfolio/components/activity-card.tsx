import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import {
  activityFields,
  checksFor,
  longFields,
  type Activity,
  type ActivityField,
  type CheckId,
} from '../domain/activity';

const checkOrder: CheckId[] = ['complete', 'number', 'period', 'proof'];

export interface ActivityCardProps {
  index: number;
  activity: Activity;
  onChange: (field: ActivityField, value: string) => void;
  onRemove: () => void;
}

function LongField({
  label,
  hint,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-lab font-bold">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        maxLength={600}
        placeholder={placeholder}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="box-border min-h-[96px] resize-y rounded-16 border-2 border-solid border-control bg-surface px-4 py-3 text-body text-ink outline-none placeholder:text-muted focus:border-focus"
      />
      <span id={`${id}-hint`} className="text-sm text-muted">
        {hint}
      </span>
    </div>
  );
}

export function ActivityCard({ index, activity, onChange, onRemove }: ActivityCardProps) {
  const { t } = useTranslation('portfolio');
  const checks = checksFor(activity);
  const ready = checkOrder.every((id) => checks[id]);
  return (
    <Card padding="lg" className="gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-t3 font-extrabold">
          {activity.title.trim() || t('card.untitled', { number: index + 1 })}
        </h2>
        <Chip tone={ready ? 'teal' : 'neutral'}>{t(ready ? 'card.ready' : 'card.draft')}</Chip>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {activityFields
          .filter((field) => !longFields.includes(field))
          .map((field) => (
            <TextField
              key={field}
              label={t(`fields.${field}.label`)}
              hint={t(`fields.${field}.hint`)}
              placeholder={t(`fields.${field}.placeholder`)}
              value={activity[field]}
              maxLength={120}
              onChange={(event) => {
                onChange(field, event.target.value);
              }}
            />
          ))}
      </div>
      {longFields.map((field) => (
        <LongField
          key={field}
          label={t(`fields.${field}.label`)}
          hint={t(`fields.${field}.hint`)}
          placeholder={t(`fields.${field}.placeholder`)}
          value={activity[field]}
          onChange={(value) => {
            onChange(field, value);
          }}
        />
      ))}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {checkOrder.map((id) => (
          <li
            key={id}
            className={cn(
              'flex items-start gap-2 text-sm',
              checks[id] ? 'text-teal-deep' : 'text-ink-2',
            )}
          >
            <Icon name={checks[id] ? 'check' : 'info'} size={18} />
            <span>{t(`checks.${id}`)}</span>
          </li>
        ))}
      </ul>
      <div>
        <Button variant="ghost" onClick={onRemove}>
          {t('card.remove')}
        </Button>
      </div>
    </Card>
  );
}
