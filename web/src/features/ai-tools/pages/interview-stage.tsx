import { InterviewIntro } from '../components/interview-intro';
import {
  InterviewDiscarded,
  InterviewFailure,
  InterviewResultPanel,
} from '../components/interview-outcome';
import { InterviewPreparation } from '../components/interview-preparation';
import { InterviewSession } from '../components/interview-session';
import { MicrophonePermission } from '../components/microphone-permission';
import { ProcessingPanel } from '../components/processing-panel';
import { useTranslation } from 'react-i18next';
import type { PlanTier } from '@/features/auth';
import type { InterviewView } from '../hooks/use-interview-flow';
import {
  interviewAnswerSeconds,
  interviewMaxMinutes,
  interviewQuestionCount,
} from '../hooks/use-interview-page';
import type { ToolUsage } from '../interfaces/ai-tools.interface';

export interface InterviewStageProps {
  view: InterviewView;
  usage: ToolUsage;
  tier: PlanTier;
}

const processingProgress = 55;

export function InterviewStage({ view, usage, tier }: InterviewStageProps) {
  const { t } = useTranslation('aiTools');
  switch (view.kind) {
    case 'intro':
      return (
        <InterviewIntro
          usage={usage}
          tier={tier}
          questionCount={interviewQuestionCount}
          maxMinutes={interviewMaxMinutes}
          answerSeconds={interviewAnswerSeconds}
          onStart={view.start}
        />
      );
    case 'preparation':
      return <InterviewPreparation onNext={view.next} onBack={view.back} />;
    case 'permission':
    case 'denied':
      return (
        <MicrophonePermission
          denied={view.kind === 'denied'}
          requesting={view.requesting}
          onAllow={view.kind === 'denied' ? view.retry : view.allow}
          onBack={view.back}
        />
      );
    case 'session':
      return (
        <InterviewSession
          question={view.question}
          index={view.index}
          total={view.total}
          remainingSeconds={view.remainingSeconds}
          level={view.level}
          onSend={view.send}
          onRepeat={view.repeat}
        />
      );
    case 'processing':
      return (
        <ProcessingPanel
          title={t('interview.processing.title')}
          description={t('interview.processing.body')}
          progress={processingProgress}
          progressLabel={t('interview.processing.title')}
          className="max-w-[860px]"
        />
      );
    case 'failure':
      return <InterviewFailure onRetry={view.retry} onExit={view.exit} />;
    case 'result':
      return <InterviewResultPanel result={view.result} onConclude={view.conclude} />;
    case 'discarded':
      return <InterviewDiscarded result={view.result} />;
  }
}
