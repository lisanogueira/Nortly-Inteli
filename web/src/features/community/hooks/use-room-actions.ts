import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { summaryKeys } from '@/features/shell';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import { communityKeys } from '../services/community.queries';
import { roomsService } from '../services/rooms.service';

export interface RoomActions {
  joining: boolean;
  leaving: boolean;
  reminding: boolean;
  cancelling: boolean;
  join: () => void;
  leave: () => void;
  remind: (time: string) => void;
  cancel: () => void;
}

export function useRoomActions(roomId: string): RoomActions {
  const { t } = useTranslation('community');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
  };
  const goToRooms = () => {
    void navigate({ to: '/comunidade', search: { aba: 'salas' } });
  };

  const join = useMutation({
    mutationFn: () => roomsService.join(roomId),
    onSuccess: (room) => {
      queryClient.setQueryData(communityKeys.room(roomId), room);
      refresh();
    },
    onError: (error) => {
      const full = error instanceof ApiError && error.code === 'room_full';
      toast.error(full ? t('rooms.fullError') : t('rooms.joinError'));
      refresh();
    },
  });
  const leave = useMutation({
    mutationFn: () => roomsService.leave(roomId),
    onSuccess: () => {
      toast.success(t('room.leftToast'));
      refresh();
      void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
      goToRooms();
    },
    onError: () => {
      toast.error(t('room.leaveError'));
    },
  });
  const remind = useMutation({
    mutationFn: (time: string) => roomsService.remind(roomId).then((on) => ({ on, time })),
    onSuccess: ({ on, time }) => {
      toast.success(on ? t('rooms.remindOn', { time }) : t('rooms.remindOff'));
      refresh();
    },
    onError: () => {
      toast.error(t('errors.body'));
    },
  });
  const cancel = useMutation({
    mutationFn: () => roomsService.cancel(roomId),
    onSuccess: () => {
      toast.success(t('room.cancelledToast'));
      refresh();
      goToRooms();
    },
    onError: () => {
      toast.error(t('errors.body'));
    },
  });

  return {
    joining: join.isPending,
    leaving: leave.isPending,
    reminding: remind.isPending,
    cancelling: cancel.isPending,
    join: () => {
      join.mutate();
    },
    leave: () => {
      leave.mutate();
    },
    remind: (time) => {
      remind.mutate(time);
    },
    cancel: () => {
      cancel.mutate();
    },
  };
}
