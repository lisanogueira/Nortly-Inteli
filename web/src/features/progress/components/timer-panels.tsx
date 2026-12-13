import { useTranslation } from 'react-i18next';
import { formatClock } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import { TimerRing } from './timer-ring';

export interface TimerIdlePanelProps {
  minutes: number;
  streakDays: number;
  countedToday: boolean;
  onStart: () => void;
}

export function TimerIdlePanel({
  minutes,
  streakDays,
  countedToday,
  onStart,
}: TimerIdlePanelProps) {
  const { t } = useTranslation('progress');
  return (
    <>
      <TimerRing
        seconds={minutes * 60}
        ratio={null}
        caption={t('studyTimer.minutesCaption')}
        label={t('studyTimer.ringLabel', { time: formatClock(minutes * 60) })}
      />
      <p className="m-0 max-w-[480px] text-center text-lead text-ink-2">
        {t('studyTimer.intro', { minutes })}
      </p>
      {countedToday ? (
        <p className="m-0 text-center text-sm text-ink-2">
          {t('studyTimer.alreadyCounted', { count: streakDays })}
        </p>
      ) : null}
      <Button onClick={onStart}>{t('studyTimer.start', { minutes })}</Button>
      <p className="m-0 max-w-[520px] text-center text-sm text-muted">{t('studyTimer.rule')}</p>
    </>
  );
}

export interface TimerActivePanelProps {
  remainingSeconds: number;
  remainingRatio: number;
  paused: boolean;
  autoPaused: boolean;
  confirmOpen: boolean;
  onPause: () => void;
  onResume: () => void;
  onRequestEnd: () => void;
  onCancelEnd: () => void;
  onConfirmEnd: () => void;
}

function statusText(props: TimerActivePanelProps): 'autoPaused' | 'pausedInfo' | 'focus' {
  if (props.autoPaused) return 'autoPaused';
  if (props.paused) return 'pausedInfo';
  return 'focus';
}

export function TimerActivePanel(props: TimerActivePanelProps) {
  const { t } = useTranslation('progress');
  const remainingMinutes = Math.max(1, Math.floor(props.remainingSeconds / 60));
  return (
    <>
      <TimerRing
        seconds={props.remainingSeconds}
        ratio={props.remainingRatio}
        dimmed={props.paused}
        caption={props.paused ? t('studyTimer.pausedCaption') : t('studyTimer.remainingCaption')}
        label={t('studyTimer.ringLabel', { time: formatClock(props.remainingSeconds) })}
      />
      <p role="status" className="m-0 max-w-[480px] text-center text-lead text-ink-2">
        {t(`studyTimer.${statusText(props)}`)}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {props.paused ? (
          <Button onClick={props.onResume}>
            <Icon name="play" size={20} />
            {t('studyTimer.resume')}
          </Button>
        ) : (
          <Button variant="secondary" onClick={props.onPause}>
            {t('studyTimer.pause')}
          </Button>
        )}
        <Button variant="secondary" onClick={props.onRequestEnd}>
          <Icon name="stop" size={18} />
          {t('studyTimer.end')}
        </Button>
      </div>
      <Dialog
        open={props.confirmOpen}
        title={t('studyTimer.confirmTitle')}
        description={t('studyTimer.confirmBody', { count: remainingMinutes })}
        onClose={props.onCancelEnd}
      >
        <div className="flex flex-wrap gap-3">
          <Button onClick={props.onCancelEnd}>{t('studyTimer.keepStudying')}</Button>
          <Button variant="secondary" onClick={props.onConfirmEnd}>
            {t('studyTimer.endAnyway')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
