import { TrailFormCard } from '../components/trail-form-card';
import { useTrailForm } from '../hooks/use-trail-form';
import type { MentorTrail } from '../interfaces/mentorship.interface';

export interface TrailFormSectionProps {
  draft: MentorTrail | null;
  onSent: () => void;
}

export function TrailFormSection({ draft, onSent }: TrailFormSectionProps) {
  const controller = useTrailForm(draft, onSent);
  return <TrailFormCard controller={controller} />;
}
