import { queryOptions } from '@tanstack/react-query';
import { profileService } from './profile.service';

export const profileKeys = {
  all: ['profile'] as const,
  overview: () => [...profileKeys.all, 'overview'] as const,
  stickers: () => [...profileKeys.all, 'stickers'] as const,
  preferences: () => [...profileKeys.all, 'preferences'] as const,
  notifications: () => [...profileKeys.all, 'notifications'] as const,
  account: () => [...profileKeys.all, 'account'] as const,
};

export function profileOverviewQueryOptions() {
  return queryOptions({
    queryKey: profileKeys.overview(),
    queryFn: () => profileService.overview(),
    staleTime: 0,
  });
}

export function stickerShelfQueryOptions() {
  return queryOptions({
    queryKey: profileKeys.stickers(),
    queryFn: () => profileService.stickers(),
  });
}

export function preferencesQueryOptions() {
  return queryOptions({
    queryKey: profileKeys.preferences(),
    queryFn: () => profileService.preferences(),
  });
}

export function notificationsQueryOptions() {
  return queryOptions({
    queryKey: profileKeys.notifications(),
    queryFn: () => profileService.notifications(),
  });
}

export function accountQueryOptions() {
  return queryOptions({
    queryKey: profileKeys.account(),
    queryFn: () => profileService.account(),
  });
}
