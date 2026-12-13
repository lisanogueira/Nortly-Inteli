import { inject } from 'vitest';
import { minioAccessKey, minioSecretKey, testBucket } from '../../test/minio';
import { parseEnv } from '../config/env';
import { S3ObjectStorage } from './services/s3-object-storage';

function createStorage(publicUrl?: string): S3ObjectStorage {
  const endpoint = inject('TEST_S3_ENDPOINT');
  return new S3ObjectStorage(
    parseEnv({
      DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/nortly',
      JWT_SECRET: 'x'.repeat(32),
      S3_ENDPOINT: endpoint,
      S3_BUCKET: testBucket,
      S3_ACCESS_KEY_ID: minioAccessKey,
      S3_SECRET_ACCESS_KEY: minioSecretKey,
      STORAGE_PUBLIC_URL: publicUrl ?? `${endpoint}/${testBucket}`,
    }),
  );
}

it('serves an uploaded avatar anonymously and removes it', async () => {
  const storage = createStorage();
  const key = 'avatars/u1/object.png';
  const body = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
  await storage.put(key, body, 'image/png');
  const response = await fetch(storage.publicUrl(key));
  expect(response.ok).toBe(true);
  expect(response.headers.get('content-type')).toBe('image/png');
  expect(Buffer.from(await response.arrayBuffer())).toEqual(body);
  await storage.remove(key);
  expect((await fetch(storage.publicUrl(key))).ok).toBe(false);
});

it('does not expose keys outside avatars anonymously', async () => {
  const storage = createStorage();
  const key = 'private/u1/secret.txt';
  await storage.put(key, Buffer.from('secret'), 'text/plain');
  expect((await fetch(storage.publicUrl(key))).ok).toBe(false);
  await storage.remove(key);
});

it('joins the public url without duplicate slashes', () => {
  const storage = createStorage('http://cdn.test/nortly/');
  expect(storage.publicUrl('avatars/a.jpg')).toBe('http://cdn.test/nortly/avatars/a.jpg');
  expect(storage.publicUrl('/avatars/a.jpg')).toBe('http://cdn.test/nortly/avatars/a.jpg');
});
