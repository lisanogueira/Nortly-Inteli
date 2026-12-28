import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { AssessmentResult } from '../components/assessment-result';
import { ChallengeBrief } from '../components/challenge-brief';
import { PhasePanel } from '../components/phase-panel';
import { RolePicker } from '../components/role-picker';
import { SelfAssessmentForm } from '../components/self-assessment-form';
import { useChallengeSession } from '../hooks/use-challenge-session';

function BackLink() {
  const { t } = useTranslation('projectLab');
  return (
    <Link to="/projeto" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('back')}
    </Link>
  );
}

export function ChallengePage({ challengeId }: { challengeId: string }) {
  const { t } = useTranslation('projectLab');
  const state = useChallengeSession(challengeId);
  const back = <BackLink />;
  if (state.status === 'loading') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')} back={back}>
        <Skeleton className="h-64 w-full rounded-28" />
      </AppPage>
    );
  }
  if (state.status === 'error' || state.status === 'not-found') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')} back={back}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={state.status === 'error' ? t('errors.title') : t('errors.notFound')}
          description={t('errors.body')}
          {...(state.status === 'error'
            ? { actionLabel: t('errors.retry'), onAction: state.retry }
            : {})}
        />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={t('kicker')} title={state.challenge.title} back={back}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <ChallengeBrief challenge={state.challenge} />
        <div className="flex flex-col gap-6">
          {state.stage === 'roteiro' ? (
            <>
              <RolePicker value={state.role} onChange={state.setRole} />
              <PhasePanel
                phaseIndex={state.phaseIndex}
                remainingSeconds={state.timer.remainingSeconds}
                running={state.timer.running}
                started={state.timer.started}
                onToggle={state.timer.toggle}
                onNext={state.nextPhase}
                solo={state.role === 'solo'}
              />
            </>
          ) : null}
          {state.stage === 'avaliacao' ? (
            <SelfAssessmentForm
              indicators={state.indicators}
              ratings={state.ratings}
              onRate={state.rate}
              reflection={state.reflection}
              onReflection={state.setReflection}
              complete={state.complete}
              saving={state.saving}
              onSubmit={state.submit}
            />
          ) : null}
          {state.stage === 'resultado' && state.result ? (
            <AssessmentResult session={state.result} indicators={state.indicators} />
          ) : null}
        </div>
      </div>
    </AppPage>
  );
}
