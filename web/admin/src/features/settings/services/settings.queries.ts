import { queryOptions } from '@tanstack/react-query';
import { settingsService } from './settings.service';

export const settingsKeys = {
  all: ['admin-settings'] as const,
};

export const settingsQueries = {
  detail: () => queryOptions({ queryKey: settingsKeys.all, queryFn: settingsService.get }),
};
