import type {
  ProjectLabRepository,
  ProjectLabSessionRecord,
} from '../../src/project-lab/interfaces/project-lab.repository';

export class FakeProjectLabRepository implements ProjectLabRepository {
  readonly rows: ProjectLabSessionRecord[] = [];

  create(_tx: unknown, session: ProjectLabSessionRecord): Promise<void> {
    this.rows.push(session);
    return Promise.resolve();
  }

  listByUser(_tx: unknown, userId: string): Promise<ProjectLabSessionRecord[]> {
    return Promise.resolve(this.rows.filter((row) => row.userId === userId).reverse());
  }
}
