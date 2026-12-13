import { useQuery } from '@tanstack/react-query';
import type { Post } from '../interfaces/post.interface';
import { postsQueryOptions } from '../services/community.queries';
import { usePostComposer, type PostComposerView } from './use-post-composer';

interface FeedShared {
  composer: PostComposerView;
}

export type FeedState =
  | ({ status: 'loading' } & FeedShared)
  | ({ status: 'error'; retry: () => void } & FeedShared)
  | ({ status: 'empty' } & FeedShared)
  | ({ status: 'success'; posts: Post[] } & FeedShared);

export function useFeed(): FeedState {
  const query = useQuery(postsQueryOptions());
  const composer = usePostComposer();
  const shared: FeedShared = { composer };
  if (query.isPending) return { status: 'loading', ...shared };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
      ...shared,
    };
  }
  if (query.data.length === 0) return { status: 'empty', ...shared };
  return { status: 'success', posts: query.data, ...shared };
}
