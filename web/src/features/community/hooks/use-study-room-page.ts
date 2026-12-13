import { useQuery } from '@tanstack/react-query';
import { isNotFoundError } from '@/shared/lib/api-error';
import type { RoomDetail, RoomSession } from '../interfaces/room.interface';
import { roomQueryOptions } from '../services/community.queries';
import { useRoomActions, type RoomActions } from './use-room-actions';

export type StudyRoomPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'notFound' }
  | { status: 'cancelled'; room: RoomDetail }
  | { status: 'full'; room: RoomDetail }
  | { status: 'scheduled'; room: RoomDetail; actions: RoomActions }
  | { status: 'prejoin'; room: RoomDetail; actions: RoomActions }
  | {
      status: 'session';
      room: RoomDetail;
      session: RoomSession;
      fetchedAt: number;
      actions: RoomActions;
    };

export function useStudyRoomPage(roomId: string): StudyRoomPageState {
  const query = useQuery(roomQueryOptions(roomId));
  const actions = useRoomActions(roomId);
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    if (isNotFoundError(query.error)) return { status: 'notFound' };
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const room = query.data;
  if (room.status === 'cancelled') return { status: 'cancelled', room };
  if (room.session) {
    return {
      status: 'session',
      room,
      session: room.session,
      fetchedAt: query.dataUpdatedAt,
      actions,
    };
  }
  if (room.status === 'full') return { status: 'full', room };
  if (room.status === 'scheduled') return { status: 'scheduled', room, actions };
  return { status: 'prejoin', room, actions };
}
