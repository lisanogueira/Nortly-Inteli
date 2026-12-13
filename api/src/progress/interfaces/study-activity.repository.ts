import type { Tx } from '../../database/tx';

export type StudyActivityKind = 'task' | 'timer' | 'room';

export interface StudyActivityRecord {
  id: string;
  userId: string;
  kind: StudyActivityKind;
  day: string;
  activeSeconds: number | null;
  occurredAt: Date;
}

export interface StudyActivityRepository {
  create(tx: Tx, activity: StudyActivityRecord): Promise<void>;
  countsByDay(tx: Tx, userId: string): Promise<Map<string, number>>;
  countsByDayFor(tx: Tx, userIds: readonly string[]): Promise<Map<string, Map<string, number>>>;
  recentTimers(tx: Tx, userId: string, limit: number): Promise<StudyActivityRecord[]>;
  countActiveUsers(tx: Tx, from: Date, to: Date): Promise<number>;
}

export const STUDY_ACTIVITY_REPOSITORY = Symbol('STUDY_ACTIVITY_REPOSITORY');
