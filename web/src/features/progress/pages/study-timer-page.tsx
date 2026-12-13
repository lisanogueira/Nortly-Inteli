import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { Spinner } from '@/shared/ui/spinner';
import { StatePanel } from '@/shared/ui/state-panel';
import { TimerCompleted } from '../components/timer-completed';
import { TimerActivePanel, TimerIdlePanel } from '../components/timer-panels';
import { useStudyTimer } from '../hooks/use-study-timer';

function BackToProgress() {
  const { t } = useTranslation('progress');
  return (
    <Link to="/progresso" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('studyTimer.backToProgress')}
    </Link>
  );
}

function TimerFrame({ kicker, children }: { kicker: string; children: ReactNode }) {
  const { t } = useTranslation('progress');
  return (
    <AppPage kicker={kicker} title={t('studyTimer.title')} back={<BackToProgress />}>
      <Card className="min-h-[732px] w-full items-center justify-center gap-5 p-8">{children}</Card>
    </AppPage>
  );
}

export function StudyTimerPage() {
  const { t } = useTranslation('progress');
  const { minutes, view } = useStudyTimer();

  if (view.kind === 'loading') {
    return (
      <TimerFrame kicker={t('studyTimer.kickerIdle')}>
        <Skeleton className="size-[320px] rounded-full" />
        <Skeleton className="h-6 w-80" />
        <Skeleton className="h-14 w-full rounded-16" />
      </TimerFrame>
    );
  }
  if (view.kind === 'error') {
    return (
      <TimerFrame kicker={t('studyTimer.kickerIdle')}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={view.retry}
        />
      </TimerFrame>
    );
  }
  if (view.kind === 'sending') {
    return (
      <TimerFrame kicker={t('studyTimer.kickerRunning')}>
        <div role="status" className="flex items-center gap-3 text-lead text-ink-2">
          <Spinner className="text-teal" />
          {t('studyTimer.sending')}
        </div>
      </TimerFrame>
    );
  }
  if (view.kind === 'submitError') {
    return (
      <TimerFrame kicker={t('studyTimer.kickerRunning')}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('studyTimer.submitErrorTitle')}
          description={t('studyTimer.submitErrorBody')}
          actionLabel={t('studyTimer.resend')}
          onAction={view.resend}
        />
      </TimerFrame>
    );
  }
  if (view.kind === 'completed') {
    return (
      <TimerFrame kicker={t('studyTimer.kickerDone')}>
        <TimerCompleted minutes={minutes} result={view.result} onAgain={view.again} />
      </TimerFrame>
    );
  }
  if (view.kind === 'active') {
    return (
      <TimerFrame
        kicker={view.paused ? t('studyTimer.kickerPaused') : t('studyTimer.kickerRunning')}
      >
        <TimerActivePanel
          remainingSeconds={view.remainingSeconds}
          remainingRatio={view.remainingRatio}
          paused={view.paused}
          autoPaused={view.autoPaused}
          confirmOpen={view.confirmOpen}
          onPause={view.pause}
          onResume={view.resume}
          onRequestEnd={view.requestEnd}
          onCancelEnd={view.cancelEnd}
          onConfirmEnd={view.confirmEnd}
        />
      </TimerFrame>
    );
  }
  return (
    <TimerFrame kicker={t('studyTimer.kickerIdle')}>
      <TimerIdlePanel
        minutes={minutes}
        streakDays={view.streakDays}
        countedToday={view.countedToday}
        onStart={view.start}
      />
    </TimerFrame>
  );
}
