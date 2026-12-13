import { createFileRoute } from '@tanstack/react-router';
import { CommunityPage, communitySearchSchema } from '@/features/community';

export const Route = createFileRoute('/_app/comunidade/')({
  validateSearch: communitySearchSchema,
  component: CommunityRoute,
});

function CommunityRoute() {
  const { aba } = Route.useSearch();
  return <CommunityPage tab={aba ?? 'conversas'} />;
}
