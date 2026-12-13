import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { LiveStats, RangeStatus } from '../domain/text-stats';

export interface EditorPanelProps {
  draft: string;
  onChange: (value: string) => void;
  stats: LiveStats;
  range: RangeStatus;
  limits: { min: number; max: number; maxChars: number };
  dirty: boolean;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
}

const rangeTone = { short: 'brasa', ok: 'teal', long: 'erro' } as const;

export function EditorPanel(props: EditorPanelProps) {
  const { t } = useTranslation('writingLab');
  const id = useId();
  const { stats, range, limits } = props;
  const rangeLabel =
    range === 'ok'
      ? t('editor.ok')
      : range === 'short'
        ? t('editor.short', { count: limits.min - stats.words })
        : t('editor.long', { count: stats.words - limits.max });
  return (
    <Card padding="lg">
      <label htmlFor={id} className="text-lab font-bold">
        {t('editor.label')}
      </label>
      <textarea
        id={id}
        value={props.draft}
        maxLength={limits.maxChars}
        placeholder={t('editor.placeholder')}
        onChange={(event) => {
          props.onChange(event.target.value);
        }}
        className="box-border min-h-[420px] resize-y rounded-16 border-2 border-solid border-control bg-surface px-4 py-3 text-body text-ink outline-none placeholder:text-muted focus:border-focus"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={rangeTone[range]}>{t('editor.words', { count: stats.words })}</Chip>
        <Chip>{t('editor.paragraphs', { count: stats.paragraphs })}</Chip>
        <Chip>{t('editor.sentences', { count: stats.sentences })}</Chip>
        {stats.longSentences > 0 ? (
          <Chip tone="brasa">{t('editor.longSentences', { count: stats.longSentences })}</Chip>
        ) : null}
      </div>
      <p className="m-0 text-sm text-ink-2">
        {t('editor.range', { min: limits.min, max: limits.max })} · {rangeLabel}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button loading={props.saving} disabled={!props.canSave} onClick={props.onSave}>
          {t('editor.save')}
        </Button>
        <span className={cn('text-sm text-ink-2', props.dirty ? '' : 'invisible')}>
          {t('editor.unsaved')}
        </span>
      </div>
    </Card>
  );
}
