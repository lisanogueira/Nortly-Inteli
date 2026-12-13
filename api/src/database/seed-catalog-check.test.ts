import { seedCareers } from './seed-careers';
import { assertSeedCatalogPublishable, seedCatalogIssues } from './seed-catalog-check';
import type { SeedCareer } from './seed-content-types';

function careerOverStageCap(): SeedCareer {
  const base = seedCareers.find((career) => career.stages.length > 0);
  if (!base) throw new Error('fixture');
  const stages = Array.from({ length: 13 }, (_, index) => {
    const stage = base.stages[index % base.stages.length];
    if (!stage) throw new Error('fixture');
    return { ...stage, id: `${stage.id}-${index}` };
  });
  return { ...base, stages };
}

it('accepts the seeded catalog', () => {
  expect(seedCatalogIssues()).toEqual([]);
});

it('reports a career over the stage cap', () => {
  const career = careerOverStageCap();
  const found = seedCatalogIssues([career]);
  expect(found).toHaveLength(1);
  expect(found[0]?.careerId).toBe(career.id);
  expect(found[0]?.issues).toEqual(
    expect.arrayContaining([expect.objectContaining({ path: ['stages'], code: 'stages_count' })]),
  );
});

it('throws with one line per issue', () => {
  expect(() => {
    assertSeedCatalogPublishable([careerOverStageCap()]);
  }).toThrow('stages stages_count');
});
