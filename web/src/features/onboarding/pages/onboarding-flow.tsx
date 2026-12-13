import { useTranslation } from 'react-i18next';
import { AccountStep } from '../components/account-step';
import { CareerDetails } from '../components/career-details';
import { CareerList } from '../components/career-list';
import { CareerPreparing } from '../components/career-preparing';
import { DiscoveryQuestion } from '../components/discovery-question';
import { DiscoveryResult } from '../components/discovery-result';
import { NicknameStep } from '../components/nickname-step';
import { OnboardingFrame } from '../components/onboarding-frame';
import { OnboardingPreview } from '../components/onboarding-preview';
import { PlanChoiceStep } from '../components/plan-choice-step';
import { GoalQuestion, LevelQuestion, StartQuestion } from '../components/profile-questions';
import { ReminderStep } from '../components/reminder-step';
import { useOnboardingFlow, type OnboardingSession } from '../hooks/use-onboarding-flow';
import { usePointerTilt } from '../hooks/use-pointer-tilt';
import type { OnboardingCatalog } from '../interfaces/onboarding.interface';
import type { OnboardingView } from '../interfaces/onboarding-view.interface';

export interface OnboardingFlowViewProps {
  catalog: OnboardingCatalog;
  session: OnboardingSession | null;
}

interface StepContentProps {
  view: OnboardingView;
  onBack: (() => void) | undefined;
}

function StepContent({ view, onBack }: StepContentProps) {
  switch (view.kind) {
    case 'nickname':
      return <NicknameStep {...view} onBack={onBack} />;
    case 'level':
      return <LevelQuestion onBack={onBack} {...choiceProps(view)} />;
    case 'start':
      return <StartQuestion onBack={onBack} {...choiceProps(view)} />;
    case 'goal':
      return <GoalQuestion onBack={onBack} {...choiceProps(view)} />;
    case 'careers':
      return (
        <CareerList
          careers={view.careers}
          selected={view.selected}
          onSelect={view.select}
          onContinue={view.next}
          onDiscover={view.discover}
          onBack={onBack}
        />
      );
    case 'career':
      return view.career.published ? (
        <CareerDetails career={view.career} onChoose={view.choose} onBack={view.back} />
      ) : (
        <CareerPreparing
          career={view.career}
          joined={view.waitlistJoined}
          joining={view.waitlistPending}
          onJoin={view.joinWaitlist}
          onBack={view.back}
        />
      );
    case 'discovery':
      return (
        <DiscoveryQuestion
          question={view.question}
          index={view.index}
          total={view.total}
          isLast={view.isLast}
          selected={view.selected}
          submitting={view.submitting}
          onSelect={view.select}
          onContinue={view.next}
          onBack={onBack}
        />
      );
    case 'suggestions':
      return (
        <DiscoveryResult
          suggestions={view.suggestions}
          onOpen={view.open}
          onRedo={view.redo}
          onSeeAll={view.seeAll}
          onBack={onBack}
        />
      );
    case 'reminder':
      return (
        <ReminderStep
          presets={view.reminder.presets}
          choice={view.reminder.choice}
          customTime={view.reminder.customTime}
          validTime={view.reminder.validTime}
          notice={view.reminder.notice}
          onBack={onBack}
          onChoose={view.reminder.choose}
          onCustomTime={view.reminder.changeCustomTime}
          onEnable={() => {
            void view.reminder.enable();
          }}
          onContinueAnyway={view.reminder.continueAnyway}
          onSkip={view.reminder.skip}
        />
      );
    case 'account':
      return <AccountStep account={view.account} onBack={onBack} />;
    case 'plan':
      return (
        <PlanChoiceStep onBack={onBack} onContinue={view.continue} finishing={view.finishing} />
      );
  }
}

function choiceProps<Id extends string>(view: {
  selected: Id | null;
  select: (id: Id) => void;
  next: () => void;
}) {
  return { selected: view.selected, onSelect: view.select, onContinue: view.next };
}

export function OnboardingFlowView({ catalog, session }: OnboardingFlowViewProps) {
  const { t } = useTranslation('onboarding');
  const flow = useOnboardingFlow(catalog, session);
  const tilt = usePointerTilt();
  return (
    <OnboardingFrame
      stepIndex={flow.stepIndex}
      stepTotal={flow.stepTotal}
      stepKey={flow.stepKey}
      caption={t(`preview.captions.${flow.captionKey}`)}
      preview={<OnboardingPreview model={flow.preview} tilt={tilt.offset} />}
      onPreviewMove={tilt.onPointerMove}
      onPreviewLeave={tilt.onPointerLeave}
    >
      <StepContent view={flow.view} onBack={flow.canGoBack ? flow.goBack : undefined} />
    </OnboardingFrame>
  );
}
