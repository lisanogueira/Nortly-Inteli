import { useCareers } from '@/features/onboarding';
import { TrailReview } from '../components/trail-review';
import { TrailApproved, TrailFeedback } from '../components/trail-result';
import type { TrailPageState } from '../hooks/use-trail-page';
import { useTimeLabel } from '../hooks/use-time-label';
import { TrailFormSection } from './trail-form-section';

type TrailReady = Extract<TrailPageState, { status: 'success' }>;

export function TrailContent({ page }: { page: TrailReady }) {
  const { careers } = useCareers();
  const label = useTimeLabel();
  const { trail } = page;
  if (!trail) return <TrailFormSection draft={null} onSent={page.finishEditing} />;
  if (page.editing) {
    return (
      <TrailFormSection
        draft={trail.status === 'adjust' ? trail : null}
        onSent={page.finishEditing}
      />
    );
  }
  if (trail.status === 'review') {
    return <TrailReview days={5} sentLabel={label.sentAt(trail.submittedAt)} />;
  }
  if (trail.status === 'approved') {
    return (
      <TrailApproved
        career={careers.find((career) => career.id === trail.career)?.name ?? trail.career}
      />
    );
  }
  return <TrailFeedback kind={trail.status} onAction={page.startEditing} />;
}
