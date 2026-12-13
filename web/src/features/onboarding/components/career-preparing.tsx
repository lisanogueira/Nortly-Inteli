import { useTranslation } from 'react-i18next';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { OnboardingCareer } from '../interfaces/onboarding.interface';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

export interface CareerPreparingProps {
  career: OnboardingCareer;
  joined: boolean;
  joining: boolean;
  onJoin: () => void;
  onBack: () => void;
}

export function CareerPreparing({ career, joined, joining, onJoin, onBack }: CareerPreparingProps) {
  const { t } = useTranslation('onboarding');
  return (
    <>
      <QuestionHeading kicker={t('details.kicker')} title={t('details.title')} />
      <Card className="gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-t2 font-extrabold">{career.name}</h2>
          <Chip icon="timer">{t('details.reviewing')}</Chip>
        </div>
        <p className="text-lead text-ink-2">{career.summary}</p>
        <div className="flex flex-col gap-0.5 rounded-20 bg-sunken p-4">
          <span className="text-lab font-bold">{t('details.notifyTitle')}</span>
          <span className="text-sm text-muted">{t('details.notifyBody')}</span>
        </div>
      </Card>
      <Callout icon="info">{t('details.reviewNote')}</Callout>
      <ContinueFooter
        label={joined ? t('details.notified') : t('details.notify')}
        ready={!joined}
        loading={joining}
        backLabel={t('details.chooseOther')}
        onBack={onBack}
        onContinue={onJoin}
      />
    </>
  );
}
