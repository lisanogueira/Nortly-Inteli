import type { BaseSyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanTier } from '@/features/auth';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Segmented } from '@/shared/ui/segmented';
import type { ResumeFormView } from '../hooks/use-resume-form';
import { jobDescriptionMaxChars } from '../schemas/resume-form.schema';
import type { ToolUsage } from '../interfaces/ai-tools.interface';
import { PdfDropZone } from './pdf-drop-zone';
import { ResumeExtras } from './resume-extras';
import { TextAreaField } from './text-area-field';
import { UsageChip } from './usage-chip';

export interface ResumeFormCardProps {
  view: ResumeFormView;
  usage: ToolUsage;
  tier: PlanTier;
  onSubmit: (event?: BaseSyntheticEvent) => void;
  className?: string;
}

export function ResumeFormCard({ view, usage, tier, onSubmit, className }: ResumeFormCardProps) {
  const { t } = useTranslation('aiTools');
  const pdf = view.mode === 'pdf';
  const sourceOptions = [
    { value: 'pdf', label: t('resume.form.pdf') },
    { value: 'text', label: t('resume.form.text') },
  ] as const;
  return (
    <Card className={cn('gap-4', className)}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <h2 className="text-t2 font-extrabold">{t('resume.form.title')}</h2>
        <Segmented
          label={t('resume.form.source')}
          value={view.mode}
          options={sourceOptions}
          onChange={view.setMode}
        />
        {pdf ? (
          <PdfDropZone
            file={view.file}
            error={view.fileError}
            active={view.dropActive}
            handlers={view.dropHandlers}
            onSelect={view.selectFile}
          />
        ) : (
          <TextAreaField
            label={t('resume.form.textLabel')}
            placeholder={t('resume.form.textPlaceholder')}
            field={view.textField}
            error={view.textError}
            rows={10}
          />
        )}
        <div className="flex flex-col gap-1.5">
          <TextAreaField
            label={t('resume.form.jobLabel')}
            placeholder={t('resume.form.jobPlaceholder')}
            field={view.jobDescriptionField}
            error={view.jobDescriptionError}
            rows={5}
          />
          <span className="text-sm text-muted">
            {t('resume.form.jobCounter', {
              used: formatNumber(view.jobDescriptionLength),
              max: formatNumber(jobDescriptionMaxChars),
            })}
          </span>
        </div>
        <UsageChip usage={usage} tier={tier} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!view.canSubmit}>
            {t('resume.form.submit')}
          </Button>
        </div>
        <ResumeExtras view={view} />
      </form>
    </Card>
  );
}
