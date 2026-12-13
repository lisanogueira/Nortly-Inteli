import { MentorBioCard } from '../components/mentor-bio-card';
import { MentorVerified } from '../components/mentor-verified';
import { useMentorBioForm } from '../hooks/use-mentor-bio-form';
import type { MentorshipState } from '../interfaces/mentorship.interface';

export interface MentorVerifiedSectionProps {
  mentorship: MentorshipState;
}

export function MentorVerifiedSection({ mentorship }: MentorVerifiedSectionProps) {
  const controller = useMentorBioForm(mentorship);
  return (
    <>
      <MentorVerified />
      <MentorBioCard controller={controller} />
    </>
  );
}
