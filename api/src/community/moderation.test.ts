import { FakeBlockRepository } from '../../test/fakes/block-repository';
import { fakeDatabase } from '../../test/fakes/database';
import { FakeReportRepository } from '../../test/fakes/report-repository';
import { Moderation } from './moderation';

const at = new Date('2026-10-21T15:00:00Z');

function setup() {
  const blocks = new FakeBlockRepository();
  const reports = new FakeReportRepository();
  return { blocks, reports, moderation: new Moderation(blocks, reports), database: fakeDatabase() };
}

it('collects blocked people and reported content for the viewer only', async () => {
  const { blocks, reports, moderation, database } = setup();
  await blocks.insertIfAbsent(null, 'ana', 'bia', at);
  await blocks.insertIfAbsent(null, 'caio', 'dani', at);
  await reports.insertIfAbsent(null, {
    id: 'r1',
    reporterId: 'ana',
    targetType: 'post',
    targetId: 'p1',
    reason: 'spam',
    createdAt: at,
  });
  await reports.insertIfAbsent(null, {
    id: 'r2',
    reporterId: 'ana',
    targetType: 'room',
    targetId: 'room1',
    reason: 'other',
    createdAt: at,
  });
  const hidden = await database.transaction((tx) => moderation.hiddenFor(tx, 'ana'));
  expect([...hidden.blockedUserIds]).toEqual(['bia']);
  expect([...hidden.posts]).toEqual(['p1']);
  expect([...hidden.rooms]).toEqual(['room1']);
  expect(hidden.replies.size).toBe(0);
  const other = await database.transaction((tx) => moderation.hiddenFor(tx, 'bia'));
  expect(other.blockedUserIds.size).toBe(0);
});

it('answers who blocked whom in one direction only', async () => {
  const { blocks, moderation, database } = setup();
  await blocks.insertIfAbsent(null, 'ana', 'bia', at);
  expect(await database.transaction((tx) => moderation.hasBlocked(tx, 'ana', 'bia'))).toBe(true);
  expect(await database.transaction((tx) => moderation.hasBlocked(tx, 'bia', 'ana'))).toBe(false);
  expect(await database.transaction((tx) => moderation.blockedBy(tx, 'ana'))).toEqual(['bia']);
});

it('unblocks once', async () => {
  const { blocks, moderation, database } = setup();
  await blocks.insertIfAbsent(null, 'ana', 'bia', at);
  expect(await database.transaction((tx) => moderation.unblock(tx, 'ana', 'bia'))).toBe(true);
  expect(await database.transaction((tx) => moderation.unblock(tx, 'ana', 'bia'))).toBe(false);
});
