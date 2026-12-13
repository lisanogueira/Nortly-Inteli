import type {
  GeneratedPromptRecord,
  GeneratedPromptRepository,
} from '../../src/writing-lab/interfaces/generated-prompt.repository';

export class FakeGeneratedPromptRepository implements GeneratedPromptRepository {
  readonly rows: GeneratedPromptRecord[] = [];

  create(_tx: unknown, prompt: GeneratedPromptRecord): Promise<void> {
    this.rows.push(prompt);
    return Promise.resolve();
  }

  listByUser(_tx: unknown, userId: string): Promise<GeneratedPromptRecord[]> {
    return Promise.resolve(this.rows.filter((row) => row.userId === userId).reverse());
  }

  findOwned(_tx: unknown, userId: string, id: string): Promise<GeneratedPromptRecord | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id && row.userId === userId) ?? null);
  }

  countSince(_tx: unknown, userId: string, since: Date): Promise<number> {
    return Promise.resolve(
      this.rows.filter((row) => row.userId === userId && row.createdAt >= since).length,
    );
  }
}
