import { fakeDatabase } from '../../test/fakes/database';
import { FakeRecommendationVisibilityRepository } from '../../test/fakes/recommendation-visibility-repository';
import { RecommendationModeration } from './recommendation-moderation';

const at = new Date('2026-10-26T15:00:00Z');

function setup() {
  const repository = new FakeRecommendationVisibilityRepository();
  repository.known.add('r1');
  return { repository, moderation: new RecommendationModeration(repository), db: fakeDatabase() };
}

it('hides a recommendation once and restores it', async () => {
  const { repository, moderation, db } = setup();
  await expect(db.transaction((tx) => moderation.hide(tx, 'r1', at))).resolves.toBe(true);
  expect(repository.hidden.get('r1')).toEqual(at);
  await expect(db.transaction((tx) => moderation.hide(tx, 'r1', at))).resolves.toBe(false);
  await expect(db.transaction((tx) => moderation.restore(tx, 'r1'))).resolves.toBe(true);
  expect(repository.hidden.size).toBe(0);
});

it('answers false for a recommendation that does not exist or is not hidden', async () => {
  const { moderation, db } = setup();
  await expect(db.transaction((tx) => moderation.hide(tx, 'ghost', at))).resolves.toBe(false);
  await expect(db.transaction((tx) => moderation.restore(tx, 'r1'))).resolves.toBe(false);
});
