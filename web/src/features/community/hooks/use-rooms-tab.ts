import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { RoomSlot, RoomSummary } from '../interfaces/room.interface';
import { communityKeys, roomsQueryOptions } from '../services/community.queries';
import { roomsService } from '../services/rooms.service';
import { useCreateRoom, type CreateRoomView } from './use-create-room';

export type CareerFilter = string;
export type SlotFilter = 'all' | RoomSlot;

interface RoomsShared {
  career: CareerFilter;
  slot: SlotFilter;
  setCareer: (career: CareerFilter) => void;
  setSlot: (slot: SlotFilter) => void;
  createRoom: CreateRoomView;
}

export type RoomsTabState =
  | ({ status: 'loading' } & RoomsShared)
  | ({ status: 'error'; retry: () => void } & RoomsShared)
  | ({ status: 'empty' } & RoomsShared)
  | ({
      status: 'success';
      rooms: RoomSummary[];
      pendingRoomId: string | null;
      join: (room: RoomSummary) => void;
      remind: (room: RoomSummary) => void;
    } & RoomsShared);

export function useRoomsTab(): RoomsTabState {
  const { t } = useTranslation('community');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery(roomsQueryOptions());
  const createRoom = useCreateRoom();
  const [career, setCareer] = useState<CareerFilter>('all');
  const [slot, setSlot] = useState<SlotFilter>('all');

  const join = useMutation({
    mutationFn: (room: RoomSummary) => roomsService.join(room.id),
    onSuccess: (room) => {
      queryClient.setQueryData(communityKeys.room(room.id), room);
      void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
      void navigate({ to: '/salas/$roomId', params: { roomId: room.id } });
    },
    onError: (error) => {
      const full = error instanceof ApiError && error.code === 'room_full';
      toast.error(full ? t('rooms.fullError') : t('rooms.joinError'));
      void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
    },
  });
  const remind = useMutation({
    mutationFn: (room: RoomSummary) => roomsService.remind(room.id),
    onSuccess: (reminded, room) => {
      toast.success(reminded ? t('rooms.remindOn', { time: room.time }) : t('rooms.remindOff'));
      void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
    },
    onError: () => {
      toast.error(t('errors.body'));
    },
  });

  const shared: RoomsShared = {
    career,
    slot,
    setCareer,
    setSlot,
    createRoom,
  };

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
  const rooms = query.data.filter(
    (room) =>
      (career === 'all' || room.careerId === career) && (slot === 'all' || room.slot === slot),
  );
  if (rooms.length === 0) return { status: 'empty', ...shared };
  const pending = join.isPending ? join.variables : remind.isPending ? remind.variables : null;
  return {
    status: 'success',
    rooms,
    pendingRoomId: pending?.id ?? null,
    join: (room) => {
      join.mutate(room);
    },
    remind: (room) => {
      remind.mutate(room);
    },
    ...shared,
  };
}
