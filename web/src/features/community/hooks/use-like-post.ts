import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { communityKeys } from '../services/community.queries';
import { communityService } from '../services/community.service';

export function useLikePost(): (postId: string) => void {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const like = useMutation({
    mutationFn: (postId: string) => communityService.like(postId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: communityKeys.posts() });
    },
    onError: () => {
      toast.error(t('post.likeError'));
    },
  });
  return (postId) => {
    like.mutate(postId);
  };
}
