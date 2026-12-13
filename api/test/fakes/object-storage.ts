import type { ObjectStorage } from '../../src/storage/interfaces/object-storage';

export interface StoredObject {
  body: Buffer;
  contentType: string;
}

export class FakeObjectStorage implements ObjectStorage {
  readonly objects = new Map<string, StoredObject>();
  failRemove = false;

  put(key: string, body: Buffer, contentType: string): Promise<void> {
    this.objects.set(key, { body, contentType });
    return Promise.resolve();
  }

  remove(key: string): Promise<void> {
    if (this.failRemove) return Promise.reject(new Error('storage unavailable'));
    this.objects.delete(key);
    return Promise.resolve();
  }

  publicUrl(key: string): string {
    return `https://files.nortly.test/${key}`;
  }
}
