import { createFileRoute } from '@tanstack/react-router';
import { ChallengePage } from '@/features/project-lab';

export const Route = createFileRoute('/_app/projeto/$challengeId')({
  component: ChallengeRoute,
});

function ChallengeRoute() {
  const { challengeId } = Route.useParams();
  return <ChallengePage challengeId={challengeId} />;
}
