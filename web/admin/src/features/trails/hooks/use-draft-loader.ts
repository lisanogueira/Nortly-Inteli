import { useQuery } from '@tanstack/react-query';
import { useAdminSession } from '@admin/features/auth';
import { catalogQueries } from '../services/catalog.queries';
import { draftsQueries } from '../services/drafts.queries';

export function useDraftLoader(draftId: string) {
  const { session } = useAdminSession();
  const founder = session?.role === 'founder';
  const query = useQuery({ ...draftsQueries.detail(draftId), enabled: founder });
  const careerId = query.data?.careerId ?? '';
  const career = useQuery({
    ...catalogQueries.career(careerId),
    enabled: founder && careerId !== '',
  });
  const careerHasRevision =
    career.data !== undefined
      ? career.data.revisions.length > 0 || career.data.currentRevision !== null
      : query.data?.basedOnRevisionId != null;
  return { founder, query, careerHasRevision };
}
