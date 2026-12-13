import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useShellSummary } from '@/features/shell';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import { communityKeys } from '../services/community.queries';
import { roomsService } from '../services/rooms.service';

export interface LiveRoomView {
  name: string;
  time: string;
  participants: number;
  joining: boolean;
  join: () => void;
}

export function useCommunityRail(): { liveRoom: LiveRoomView | null } {
  const { t } = useTranslation('community');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const summary = useShellSummary();
  const room = summary.status === 'success' ? summary.summary.studyRoom : null;
  const join = useMutation({
    mutationFn: (roomId: string) => roomsService.join(roomId),
    onSuccess: (detail) => {
      queryClient.setQueryData(communityKeys.room(detail.id), detail);
      void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
      void navigate({ to: '/salas/$roomId', params: { roomId: detail.id } });
    },
    onError: (error) => {
      const full = error instanceof ApiError && error.code === 'room_full';
      toast.error(full ? t('rooms.fullError') : t('rooms.joinError'));
      void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
    },
  });
  if (!room) return { liveRoom: null };
  return {
    liveRoom: {
      name: room.name,
      time: room.time,
      participants: room.participants,
      joining: join.isPending,
      join: () => {
        join.mutate(room.id);
      },
    },
  };
}
