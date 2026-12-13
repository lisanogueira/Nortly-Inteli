import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { Skeleton } from '@/shared/ui/skeleton';
import { BackToProfile } from '../components/back-to-profile';
import { MentorIntro } from '../components/mentor-intro';
import { MentorPending } from '../components/mentor-pending';
import { MentorRefused } from '../components/mentor-refused';
import { useMentorshipPage, type MentorshipPageState } from '../hooks/use-mentorship-page';
import { useTimeLabel } from '../hooks/use-time-label';
import { MentorshipForm } from './mentorship-form';
import { MentorVerifiedSection } from './mentor-verified-section';

type MentorshipReady = Extract<MentorshipPageState, { status: 'success' }>;

function MentorshipView({ page }: { page: MentorshipReady }) {
  const { mentorship } = page;
  const label = useTimeLabel();
  if (mentorship.status === 'verified') return <MentorVerifiedSection mentorship={mentorship} />;
  if (mentorship.status === 'pending') {
    return (
      <MentorPending
        days={mentorship.reviewBusinessDays}
        sentLabel={mentorship.submittedAt ? label.sentAt(mentorship.submittedAt) : ''}
      />
    );
  }
  if (page.step === 'form') return <MentorshipForm page={page} />;
  if (mentorship.status === 'refused') {
    return (
      <MentorRefused
        retryDays={mentorship.retryDays}
        retryOn={mentorship.retryAvailableAt ? label.shortDate(mentorship.retryAvailableAt) : null}
        onRetry={page.openForm}
      />
    );
  }
  return <MentorIntro connecting={page.connecting} onConnect={page.connect} />;
}

export function MentorshipPage() {
  const { t } = useTranslation('mentorship');
  const page = useMentorshipPage();
  return (
    <AppPage
      kicker={t('kicker')}
      title={t(page.status === 'success' ? page.titleKey : 'intro.title')}
      back={<BackToProfile />}
    >
      {page.status === 'loading' ? (
        <Skeleton className="h-80 w-full max-w-[960px] rounded-28" />
      ) : null}
      {page.status === 'error' ? (
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
          className="max-w-[960px]"
        />
      ) : null}
      {page.status === 'success' ? (
        <div className="flex w-full max-w-[960px] flex-col">
          <MentorshipView page={page} />
        </div>
      ) : null}
    </AppPage>
  );
}
