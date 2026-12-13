import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';
import type { IconName } from '@/shared/ui/icon-registry';
import { TextField } from '@/shared/ui/text-field';
import { Toggle } from '@/shared/ui/toggle';
import type { ResumeFormView } from '../hooks/use-resume-form';
import { FilePickerButton } from './file-picker-button';
import { TextAreaField } from './text-area-field';

interface ExtraRowProps {
  icon: IconName;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  children: ReactNode;
}

function ExtraRow({ icon, title, description, enabled, onToggle, children }: ExtraRowProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-solid border-line py-3 last:border-b-0">
      <div className="flex items-center gap-3">
        <IconTile icon={icon} />
        <span className="flex flex-1 flex-col">
          <span className="text-lab font-bold">{title}</span>
          <span className="text-sm text-muted">{description}</span>
        </span>
        <Toggle checked={enabled} label={title} onChange={onToggle} />
      </div>
      {enabled ? children : null}
    </div>
  );
}

export interface ResumeExtrasProps {
  view: ResumeFormView;
}

export function ResumeExtras({ view }: ResumeExtrasProps) {
  const { t } = useTranslation('aiTools');
  return (
    <details className="flex flex-col gap-2.5">
      <summary className="cursor-pointer list-none text-btn-sm font-bold text-ink-2">
        {t('resume.form.extrasTitle')}
      </summary>
      <div className="mt-2.5 flex flex-col rounded-20 bg-sunken px-5 py-1">
        <ExtraRow
          icon="github"
          title={t('resume.form.githubTitle')}
          description={t('resume.form.githubBody')}
          enabled={view.githubEnabled}
          onToggle={view.setGithubEnabled}
        >
          <TextField
            label={t('resume.form.githubLabel')}
            placeholder={t('resume.form.githubPlaceholder')}
            error={view.githubError}
            autoComplete="off"
            {...view.githubField}
          />
        </ExtraRow>
        <ExtraRow
          icon="linkedin"
          title={t('resume.form.linkedinTitle')}
          description={t('resume.form.linkedinBody')}
          enabled={view.linkedinEnabled}
          onToggle={view.setLinkedinEnabled}
        >
          {view.linkedinFile ? (
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="teal" icon="document">
                {view.linkedinFile.name}
              </Chip>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  view.selectLinkedinFile(null);
                }}
              >
                {t('resume.form.remove')}
              </Button>
            </div>
          ) : (
            <>
              <FilePickerButton
                label={t('resume.form.linkedinPdf')}
                icon="upload"
                onSelect={view.selectLinkedinFile}
                className="self-start"
              />
              <TextAreaField
                label={t('resume.form.linkedinTextLabel')}
                placeholder={t('resume.form.linkedinTextPlaceholder')}
                field={view.linkedinTextField}
                error={undefined}
                rows={4}
              />
            </>
          )}
          {view.linkedinError ? (
            <span role="alert" className="text-sm text-erro-deep">
              {view.linkedinError}
            </span>
          ) : null}
        </ExtraRow>
      </div>
    </details>
  );
}
