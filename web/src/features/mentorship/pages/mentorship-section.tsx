import { Skeleton } from '@/shared/ui/skeleton';
import {
  MentorshipSectionCard,
  MentorshipSectionRetry,
} from '../components/mentorship-section-card';
import { useMentorshipSection } from '../hooks/use-mentorship-section';

export function MentorshipSection() {
  const section = useMentorshipSection();
  if (section.status === 'loading') return <Skeleton className="h-64 rounded-28" />;
  if (section.status === 'error') return <MentorshipSectionRetry onRetry={section.retry} />;
  return <MentorshipSectionCard mentorship={section.mentorship} />;
}
