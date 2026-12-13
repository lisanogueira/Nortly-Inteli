import { ApplicationForm } from '../components/application-form';
import { useApplicationForm } from '../hooks/use-application-form';
import type { MentorshipPageState } from '../hooks/use-mentorship-page';

type MentorshipReady = Extract<MentorshipPageState, { status: 'success' }>;

export function MentorshipForm({ page }: { page: MentorshipReady }) {
  const controller = useApplicationForm(page.mentorship);
  return <ApplicationForm controller={controller} onBack={page.backToIntro} />;
}
