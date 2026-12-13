import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Icon } from '@/shared/ui/icon';
import { LogoMark } from '@/shared/ui/logo';
import { TextField } from '@/shared/ui/text-field';
import type { ReminderPreset } from '../interfaces/onboarding.interface';
import type { PermissionNotice, ReminderChoice } from '../interfaces/onboarding-view.interface';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

export interface ReminderStepProps {
  presets: readonly ReminderPreset[];
  choice: ReminderChoice;
  customTime: string;
  validTime: string | null;
  notice: PermissionNotice;
  onBack: (() => void) | undefined;
  onChoose: (choice: ReminderChoice) => void;
  onCustomTime: (value: string) => void;
  onEnable: () => void;
  onContinueAnyway: () => void;
  onSkip: () => void;
}

interface TimeChipProps {
  selected: boolean;
  mono?: boolean;
  children: string;
  onClick: () => void;
}

function TimeChip({ selected, mono = false, children, onClick }: TimeChipProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'box-border min-h-14 cursor-pointer rounded-28 border-[3px] border-solid bg-surface px-7 text-[20px] font-extrabold text-ink',
        mono && 'font-mono',
        selected ? 'border-ink' : 'border-surface hover:border-line',
      )}
    >
      {children}
    </button>
  );
}

function ReminderPreview({ time }: { time: string }) {
  const { t } = useTranslation('onboarding');
  return (
    <div
      aria-label={t('reminder.preview.label')}
      role="figure"
      className="flex items-start gap-3 rounded-22 bg-surface p-4"
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-12 bg-sunken">
        <LogoMark height={24} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center justify-between gap-2 text-xs text-muted">
          <span className="font-display text-sm font-extrabold text-ink-2">
            {t('reminder.preview.app')}
          </span>
          <span className="font-mono">{t('reminder.preview.when', { time })}</span>
        </span>
        <span className="text-lab font-bold">{t('reminder.preview.title')}</span>
        <span className="text-sm text-ink-2">{t('reminder.preview.body')}</span>
      </span>
    </div>
  );
}

export function ReminderStep(props: ReminderStepProps) {
  const { t } = useTranslation('onboarding');
  const blocked = props.notice === 'denied' || props.notice === 'unsupported';
  return (
    <>
      <QuestionHeading
        kicker={t('reminder.kicker')}
        title={t('reminder.title')}
        lead={t('reminder.lead')}
      />
      <div
        role="radiogroup"
        aria-label={t('reminder.timesLabel')}
        className="flex flex-wrap gap-2.5"
      >
        {props.presets.map((preset) => (
          <TimeChip
            key={preset}
            mono
            selected={props.choice === preset}
            onClick={() => {
              props.onChoose(preset);
            }}
          >
            {preset}
          </TimeChip>
        ))}
        <TimeChip
          selected={props.choice === 'custom'}
          onClick={() => {
            props.onChoose('custom');
          }}
        >
          {t('reminder.other')}
        </TimeChip>
      </div>
      {props.choice === 'custom' ? (
        <TextField
          type="time"
          label={t('reminder.customLabel')}
          value={props.customTime}
          error={props.customTime && !props.validTime ? t('reminder.invalidTime') : undefined}
          onChange={(event) => {
            props.onCustomTime(event.target.value);
          }}
        />
      ) : null}
      {props.validTime ? <ReminderPreview time={props.validTime} /> : null}
      {blocked ? (
        <Callout icon="info" tone="neutral">
          <span className="block font-bold text-ink">{t('reminder.deniedTitle')}</span>
          {props.notice === 'denied' ? t('reminder.deniedBody') : t('reminder.unsupportedBody')}
        </Callout>
      ) : (
        <p className="flex items-start gap-2 text-sm text-muted">
          <Icon name="bell" size={18} className="text-teal-deep" />
          {t('reminder.permissionNote')}
        </p>
      )}
      {blocked ? (
        <ContinueFooter
          label={t('reminder.continueAnyway')}
          onBack={props.onBack}
          onContinue={props.onContinueAnyway}
        />
      ) : (
        <ContinueFooter
          label={t('reminder.enable')}
          ready={props.validTime !== null}
          loading={props.notice === 'asking'}
          onBack={props.onBack}
          onContinue={props.onEnable}
          secondary={
            <Button variant="ghost" onClick={props.onSkip}>
              {t('reminder.skip')}
            </Button>
          }
        />
      )}
    </>
  );
}
