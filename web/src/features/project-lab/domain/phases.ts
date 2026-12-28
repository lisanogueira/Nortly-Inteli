import type { GroupRole } from '../interfaces/project-lab.interface';

export const phases = [
  { key: 'entender', minutes: 5 },
  { key: 'ideias', minutes: 10 },
  { key: 'decidir', minutes: 10 },
  { key: 'apresentar', minutes: 5 },
] as const;

export type PhaseKey = (typeof phases)[number]['key'];

export const groupRoles: readonly GroupRole[] = [
  'facilitador',
  'guardiao-do-tempo',
  'relator',
  'questionador',
  'solo',
];

export const ratingScale = [0, 1, 2, 3] as const;

export function isComplete(ratings: Record<string, number>, indicatorIds: string[]): boolean {
  return indicatorIds.every((id) => ratings[id] !== undefined);
}
