import type { EssayReview } from '../../src/writing-lab/interfaces/essay-reviewer';
import type {
  EssayRecord,
  EssayRepository,
  EssaySummaryRecord,
  EssayVersionRecord,
  NewVersion,
} from '../../src/writing-lab/interfaces/essay.repository';

export class FakeEssayRepository implements EssayRepository {
  readonly essays = new Map<string, EssayRecord>();
  readonly versionRows: EssayVersionRecord[] = [];

  create(_tx: unknown, essay: EssayRecord): Promise<void> {
    this.essays.set(essay.id, essay);
    return Promise.resolve();
  }

  findOwned(_tx: unknown, userId: string, essayId: string): Promise<EssayRecord | null> {
    const essay = this.essays.get(essayId);
    return Promise.resolve(essay?.userId === userId ? essay : null);
  }

  listByUser(_tx: unknown, userId: string): Promise<EssaySummaryRecord[]> {
    const mine = [...this.essays.values()].filter((essay) => essay.userId === userId);
    return Promise.resolve(
      mine.map((essay) => {
        const rows = this.versionRows.filter((row) => row.essayId === essay.id);
        return {
          ...essay,
          versionCount: rows.length,
          lastWordCount: rows.at(-1)?.wordCount ?? null,
        };
      }),
    );
  }

  versions(_tx: unknown, essayId: string): Promise<EssayVersionRecord[]> {
    return Promise.resolve(this.versionRows.filter((row) => row.essayId === essayId));
  }

  addVersion(_tx: unknown, version: NewVersion): Promise<EssayVersionRecord> {
    const number = this.versionRows.filter((row) => row.essayId === version.essayId).length + 1;
    const row: EssayVersionRecord = {
      ...version,
      number,
      review: null,
      modelId: null,
      reviewedAt: null,
    };
    this.versionRows.push(row);
    return Promise.resolve(row);
  }

  saveReview(
    _tx: unknown,
    versionId: string,
    review: EssayReview,
    modelId: string,
    at: Date,
  ): Promise<void> {
    const row = this.versionRows.find((candidate) => candidate.id === versionId);
    if (row) Object.assign(row, { review, modelId, reviewedAt: at });
    return Promise.resolve();
  }

  reviewsSince(_tx: unknown, userId: string, since: Date): Promise<number> {
    const owned = new Set(
      [...this.essays.values()].filter((essay) => essay.userId === userId).map((essay) => essay.id),
    );
    return Promise.resolve(
      this.versionRows.filter(
        (row) => owned.has(row.essayId) && row.reviewedAt !== null && row.reviewedAt >= since,
      ).length,
    );
  }
}
