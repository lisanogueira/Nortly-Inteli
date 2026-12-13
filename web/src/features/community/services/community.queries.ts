import { queryOptions } from '@tanstack/react-query';
import { communityService } from './community.service';
import { roomsService } from './rooms.service';

export const communityKeys = {
  all: ['community'] as const,
  posts: () => [...communityKeys.all, 'posts'] as const,
  post: (postId: string) => [...communityKeys.all, 'posts', postId] as const,
  rooms: () => [...communityKeys.all, 'rooms'] as const,
  room: (roomId: string) => [...communityKeys.all, 'rooms', roomId] as const,
  mentors: () => [...communityKeys.all, 'mentors'] as const,
  person: (personId: string) => [...communityKeys.all, 'people', personId] as const,
};

export function postsQueryOptions() {
  return queryOptions({ queryKey: communityKeys.posts(), queryFn: () => communityService.posts() });
}

export function postQueryOptions(postId: string) {
  return queryOptions({
    queryKey: communityKeys.post(postId),
    queryFn: () => communityService.post(postId),
  });
}

export function roomsQueryOptions() {
  return queryOptions({ queryKey: communityKeys.rooms(), queryFn: () => roomsService.list() });
}

export function roomQueryOptions(roomId: string) {
  return queryOptions({
    queryKey: communityKeys.room(roomId),
    queryFn: () => roomsService.get(roomId),
  });
}

export function mentorsQueryOptions() {
  return queryOptions({
    queryKey: communityKeys.mentors(),
    queryFn: () => communityService.mentors(),
  });
}

export function personQueryOptions(personId: string) {
  return queryOptions({
    queryKey: communityKeys.person(personId),
    queryFn: () => communityService.person(personId),
  });
}
