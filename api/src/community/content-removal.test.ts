import { FakeContentRemovalRepository } from '../../test/fakes/content-removal-repository';
import { fakeDatabase } from '../../test/fakes/database';
import { ContentRemoval } from './content-removal';

const removedAt = new Date('2026-10-26T15:00:00Z');

function setup() {
  const repository = new FakeContentRemovalRepository();
  return { repository, removal: new ContentRemoval(repository), database: fakeDatabase() };
}

it.each(['post', 'reply', 'room'] as const)('removes and restores a %s', async (type) => {
  const { repository, removal, database } = setup();
  repository.add({ type, id: 'x' });
  await expect(
    database.transaction((tx) => removal.remove(tx, { type, id: 'x' }, removedAt)),
  ).resolves.toBe(true);
  expect(repository.get({ type, id: 'x' })?.removedAt).toEqual(removedAt);
  await expect(database.transaction((tx) => removal.restore(tx, { type, id: 'x' }))).resolves.toBe(
    true,
  );
  expect(repository.get({ type, id: 'x' })?.removedAt).toBeNull();
});

it('removes content only once', async () => {
  const { repository, removal, database } = setup();
  repository.add({ type: 'post', id: 'x' });
  await database.transaction((tx) => removal.remove(tx, { type: 'post', id: 'x' }, removedAt));
  await expect(
    database.transaction((tx) => removal.remove(tx, { type: 'post', id: 'x' }, new Date())),
  ).resolves.toBe(false);
});

it('does not resurrect a post whose text was purged', async () => {
  const { repository, removal, database } = setup();
  repository.add({ type: 'post', id: 'x' }, { text: '', removedAt });
  await expect(
    database.transaction((tx) => removal.restore(tx, { type: 'post', id: 'x' })),
  ).resolves.toBe(false);
  expect(repository.get({ type: 'post', id: 'x' })?.removedAt).toEqual(removedAt);
});

it('answers false when there is nothing to restore or remove', async () => {
  const { removal, database } = setup();
  await expect(
    database.transaction((tx) => removal.restore(tx, { type: 'reply', id: 'gone' })),
  ).resolves.toBe(false);
  await expect(
    database.transaction((tx) => removal.remove(tx, { type: 'reply', id: 'gone' }, removedAt)),
  ).resolves.toBe(false);
});

it('keeps a room cancelled by its creator cancelled after the restore', async () => {
  const { repository, removal, database } = setup();
  const cancelledAt = new Date('2026-10-26T10:00:00Z');
  repository.add({ type: 'room', id: 'r' }, { cancelledAt });
  await database.transaction((tx) => removal.remove(tx, { type: 'room', id: 'r' }, removedAt));
  await database.transaction((tx) => removal.restore(tx, { type: 'room', id: 'r' }));
  expect(repository.get({ type: 'room', id: 'r' })?.cancelledAt).toEqual(cancelledAt);
});

it('reopens a room cancelled by the removal itself', async () => {
  const { repository, removal, database } = setup();
  repository.add({ type: 'room', id: 'r' });
  await database.transaction((tx) => removal.remove(tx, { type: 'room', id: 'r' }, removedAt));
  expect(repository.get({ type: 'room', id: 'r' })?.cancelledAt).toEqual(removedAt);
  await database.transaction((tx) => removal.restore(tx, { type: 'room', id: 'r' }));
  expect(repository.get({ type: 'room', id: 'r' })?.cancelledAt).toBeNull();
});
