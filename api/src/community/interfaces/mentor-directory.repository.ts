import type { Tx } from '../../database/tx';

export interface MentorStats {
  helpedCount: number;
  recommendations: { title: string; stage: string }[];
}

export interface MentorDirectoryRepository {
  statsOf(tx: Tx, mentorIds: readonly string[]): Promise<Map<string, MentorStats>>;
}

export const MENTOR_DIRECTORY_REPOSITORY = Symbol('MENTOR_DIRECTORY_REPOSITORY');
