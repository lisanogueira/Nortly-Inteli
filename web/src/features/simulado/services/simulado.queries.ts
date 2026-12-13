import { queryOptions } from '@tanstack/react-query';
import { simuladoService } from './simulado.service';

export const simuladoKeys = {
  all: ['simulado'] as const,
  list: () => [...simuladoKeys.all, 'list'] as const,
  attempt: (id: string) => [...simuladoKeys.all, 'attempt', id] as const,
};

export function attemptsQueryOptions() {
  return queryOptions({ queryKey: simuladoKeys.list(), queryFn: () => simuladoService.list() });
}

export function attemptQueryOptions(id: string) {
  return queryOptions({
    queryKey: simuladoKeys.attempt(id),
    queryFn: () => simuladoService.get(id),
  });
}
