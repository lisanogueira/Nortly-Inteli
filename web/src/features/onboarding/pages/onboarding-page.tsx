import { useTranslation } from 'react-i18next';
import { OfflineState } from '@/features/general-states';
import { OnboardingFrame } from '../components/onboarding-frame';
import { OnboardingSkeleton } from '../components/onboarding-skeleton';
import { onboardingStepTotal } from '../hooks/use-onboarding-progress';
import { useOnboardingPage } from '../hooks/use-onboarding-page';
import type { OnboardingSession } from '../hooks/use-onboarding-flow';
import { OnboardingFlowView } from './onboarding-flow';

const loadingKey = 'loading';
const errorKey = 'error';

export interface OnboardingPageProps {
  session: OnboardingSession | null;
}

export function OnboardingPage({ session }: OnboardingPageProps) {
  const { t } = useTranslation('onboarding');
  const page = useOnboardingPage(session);

  if (page.status === 'loading') {
    return (
      <OnboardingFrame
        stepIndex={0}
        stepTotal={onboardingStepTotal}
        stepKey={loadingKey}
        caption=""
        preview={null}
      >
        <OnboardingSkeleton />
      </OnboardingFrame>
    );
  }
  if (page.status === 'error') {
    return (
      <OnboardingFrame
        stepIndex={0}
        stepTotal={onboardingStepTotal}
        stepKey={errorKey}
        caption=""
        preview={null}
      >
        <OfflineState description={t('error.body')} onRetry={page.retry} />
      </OnboardingFrame>
    );
  }
  return <OnboardingFlowView catalog={page.catalog} session={page.session} />;
}
