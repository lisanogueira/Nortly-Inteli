import { useTranslation } from 'react-i18next';
import { AccountStep } from '../components/account-step';
import { NicknameStep } from '../components/nickname-step';
import { OnboardingFrame } from '../components/onboarding-frame';
import { OnboardingPreview } from '../components/onboarding-preview';
import { FamiliarityQuestion, StartQuestion } from '../components/profile-questions';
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
    case 'familiarity':
      return <FamiliarityQuestion onBack={onBack} {...choiceProps(view)} />;
    case 'start':
      return <StartQuestion onBack={onBack} {...choiceProps(view)} />;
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
