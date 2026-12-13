import type { DatabaseService } from '../../src/database/database.service';

export class RecordingAccessCache {
  constructor(readonly events: string[] = []) {}

  invalidate(userId: string): void {
    this.events.push(`invalidate:${userId}`);
  }
}

export function committingDatabase(
  database: Pick<DatabaseService, 'transaction'>,
  events: string[],
): Pick<DatabaseService, 'transaction'> {
  return {
    transaction: async (fn) => {
      const result = await database.transaction(fn);
      events.push('commit');
      return result;
    },
  };
}
