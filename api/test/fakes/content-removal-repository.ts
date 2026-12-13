import type {
  ContentRemovalRepository,
  RemovableTarget,
} from '../../src/community/interfaces/content-removal.repository';

interface StoredContent {
  removedAt: Date | null;
  text: string;
  cancelledAt: Date | null;
}

export class FakeContentRemovalRepository implements ContentRemovalRepository {
  readonly contents = new Map<string, StoredContent>();

  add(target: RemovableTarget, overrides: Partial<StoredContent> = {}): void {
    this.contents.set(this.key(target), {
      removedAt: null,
      text: 'Texto',
      cancelledAt: null,
      ...overrides,
    });
  }

  get(target: RemovableTarget): StoredContent | undefined {
    return this.contents.get(this.key(target));
  }

  remove(_tx: unknown, target: RemovableTarget, at: Date): Promise<boolean> {
    const content = this.get(target);
    if (!content || content.removedAt) return Promise.resolve(false);
    content.removedAt = at;
    if (target.type === 'room') content.cancelledAt = content.cancelledAt ?? at;
    return Promise.resolve(true);
  }

  restore(_tx: unknown, target: RemovableTarget): Promise<boolean> {
    const content = this.get(target);
    if (!content?.removedAt) return Promise.resolve(false);
    if (target.type === 'post' && content.text === '') return Promise.resolve(false);
    if (content.cancelledAt?.getTime() === content.removedAt.getTime()) content.cancelledAt = null;
    content.removedAt = null;
    return Promise.resolve(true);
  }

  private key(target: RemovableTarget): string {
    return `${target.type}:${target.id}`;
  }
}
