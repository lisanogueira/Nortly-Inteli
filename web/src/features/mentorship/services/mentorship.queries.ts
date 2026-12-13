import { queryOptions } from '@tanstack/react-query';
import { mentorshipService } from './mentorship.service';

export const mentorshipKeys = {
  all: ['mentorship'] as const,
  state: () => [...mentorshipKeys.all, 'state'] as const,
  trail: () => [...mentorshipKeys.all, 'trail'] as const,
};

export function mentorshipStateQueryOptions() {
  return queryOptions({
    queryKey: mentorshipKeys.state(),
    queryFn: () => mentorshipService.state(),
    staleTime: 0,
  });
}

export function mentorTrailQueryOptions() {
  return queryOptions({
    queryKey: mentorshipKeys.trail(),
    queryFn: () => mentorshipService.trail(),
    staleTime: 0,
  });
}
