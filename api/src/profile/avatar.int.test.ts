import { ListObjectsV2Command } from '@aws-sdk/client-s3';
import { inject } from 'vitest';
import { createTestApp, type TestApp } from '../../test/app';
import { jpegDataUrl } from '../../test/avatar';
import { seedTestCatalog } from '../../test/catalog';
import { s3Client, testBucket } from '../../test/minio';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { avatarSchema, profileOverviewSchema } from './dtos/profile.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

it('stores the avatar in the bucket and replaces it', async () => {
  const { agent } = await onboardedAgent(testApp);
  const first = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  expect(first.avatarUrl).toMatch(/\/avatars\/[0-9a-z]+\/[0-9a-z]+\.jpg$/);
  expect((await fetch(first.avatarUrl ?? '')).ok).toBe(true);
  const second = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  expect(second.avatarUrl).not.toBe(first.avatarUrl);
  expect((await fetch(first.avatarUrl ?? '')).ok).toBe(false);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.avatarUrl).toBe(second.avatarUrl);
});

it('rejects invalid images and missing bodies', async () => {
  const { agent } = await onboardedAgent(testApp);
  const gif = await agent
    .put('/profile/avatar')
    .send({ image: 'data:image/gif;base64,R0lG' })
    .expect(422);
  expect(gif.body).toMatchObject({ code: 'invalid_avatar' });
  const empty = await agent.put('/profile/avatar').send({}).expect(422);
  expect(empty.body).toMatchObject({ code: 'invalid_avatar' });
});

it('requires a session', async () => {
  await testApp.request().put('/profile/avatar').send({ image: jpegDataUrl() }).expect(401);
  await testApp.request().delete('/profile/avatar').expect(401);
});

it('removes the avatar and its object', async () => {
  const { agent } = await onboardedAgent(testApp);
  const stored = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  const removed = avatarSchema.parse((await agent.delete('/profile/avatar').expect(200)).body);
  expect(removed.avatarUrl).toBeNull();
  expect((await fetch(stored.avatarUrl ?? '')).ok).toBe(false);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.avatarUrl).toBeNull();
});

it('deletes the avatar object when the account is deleted', async () => {
  const { agent } = await onboardedAgent(testApp);
  const stored = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  expect((await fetch(stored.avatarUrl ?? '')).ok).toBe(true);
  await agent.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  expect((await fetch(stored.avatarUrl ?? '')).ok).toBe(false);
});

it('keeps one object when two uploads race', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const responses = await Promise.all([
    agent.put('/profile/avatar').send({ image: jpegDataUrl() }),
    agent.put('/profile/avatar').send({ image: jpegDataUrl() }),
  ]);
  expect(responses.map((response) => response.status)).toEqual([200, 200]);
  const client = s3Client(inject('TEST_S3_ENDPOINT'));
  try {
    const listed = await client.send(
      new ListObjectsV2Command({ Bucket: testBucket, Prefix: `avatars/${user.id}/` }),
    );
    const keys = (listed.Contents ?? []).map((object) => object.Key);
    const rows = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.profile.findUnique({ where: { userId: user.id } }));
    expect(keys).toHaveLength(1);
    expect(keys[0]).toBe(rows?.avatarKey);
  } finally {
    client.destroy();
  }
});
