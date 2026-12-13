import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isNotFoundError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { Post, Reply } from '../interfaces/post.interface';
import { communityKeys, postQueryOptions } from '../services/community.queries';
import { communityService } from '../services/community.service';
import { useCommunityKickers } from './use-community-page';
import { useLikePost } from './use-like-post';
import { useModeration, type ModerationView } from './use-moderation';
import { useReplyComposer, type ReplyComposerView } from './use-reply-composer';

interface PostPageShared {
  kicker: string;
  moderation: ModerationView;
  likeReply: (replyId: string) => void;
}

export type PostPageState =
  | ({ status: 'loading' } & PostPageShared)
  | ({ status: 'error'; retry: () => void } & PostPageShared)
  | ({ status: 'notFound' } & PostPageShared)
  | ({ status: 'hidden' } & PostPageShared)
  | ({ status: 'removed'; replies: Reply[] } & PostPageShared)
  | ({
      status: 'success';
      post: Post;
      replies: Reply[];
      like: () => void;
      composer: ReplyComposerView;
    } & PostPageShared);

export function usePostPage(postId: string): PostPageState {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const query = useQuery(postQueryOptions(postId));
  const { threadKicker } = useCommunityKickers();
  const composer = useReplyComposer(postId);
  const likePost = useLikePost();
  const moderation = useModeration();
  const likeReply = useMutation({
    mutationFn: (replyId: string) => communityService.likeReply(postId, replyId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: communityKeys.post(postId) });
    },
    onError: () => {
      toast.error(t('post.likeError'));
    },
  });
  const shared: PostPageShared = {
    kicker: threadKicker,
    moderation,
    likeReply: (replyId) => {
      likeReply.mutate(replyId);
    },
  };

  if (query.isPending) return { status: 'loading', ...shared };
  if (query.isError) {
    if (isNotFoundError(query.error)) return { status: 'notFound', ...shared };
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
      ...shared,
    };
  }
  const detail = query.data;
  if (detail.visibility === 'hidden') return { status: 'hidden', ...shared };
  if (detail.visibility === 'removed') {
    return { status: 'removed', replies: detail.replies, ...shared };
  }
  return {
    status: 'success',
    post: detail.post,
    replies: detail.replies,
    like: () => {
      likePost(postId);
    },
    composer,
    ...shared,
  };
}
