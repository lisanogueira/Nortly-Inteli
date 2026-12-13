import type {
  WeekWindow,
  WeeklyXpRepository,
  WeeklyXpRow,
} from '../../src/ranking/interfaces/weekly-xp.repository';

export class FakeWeeklyXpRepository implements WeeklyXpRepository {
  readonly requested: WeekWindow[] = [];

  constructor(private readonly rows: WeeklyXpRow[] = []) {}

  totals(_tx: unknown, range: WeekWindow): Promise<WeeklyXpRow[]> {
    this.requested.push(range);
    return Promise.resolve(this.rows);
  }
}
