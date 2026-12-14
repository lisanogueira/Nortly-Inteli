import type { Tx } from '../../database/tx';

export interface ProjectLabSessionRecord {
  id: string;
  userId: string;
  challengeId: string;
  role: string;
  ratings: Record<string, number>;
  reflection: string;
  total: number;
  createdAt: Date;
}

export interface ProjectLabRepository {
  create(tx: Tx, session: ProjectLabSessionRecord): Promise<void>;
  listByUser(tx: Tx, userId: string): Promise<ProjectLabSessionRecord[]>;
}

export const PROJECT_LAB_REPOSITORY = Symbol('PROJECT_LAB_REPOSITORY');
