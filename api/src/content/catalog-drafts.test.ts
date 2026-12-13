import { testCareers } from '../../test/catalog-data';
import { seedCareerDocument, seedRevisionSource } from '../../test/catalog-document';
import { FakeCatalogAdminRepository } from '../../test/fakes/catalog-admin-repository';
import { FakeCatalogDraftRepository } from '../../test/fakes/catalog-draft-repository';
import { FakeCatalogRevisionRepository } from '../../test/fakes/catalog-revision-repository';
import { FakeContentRepository } from '../../test/fakes/content-repository';
import { fakeDatabase } from '../../test/fakes/database';
import { CatalogDrafts } from './catalog-drafts';
import { initialRevisionId } from './domain/initial-revision';

function setup() {
  const revisions = new FakeCatalogRevisionRepository();
  const source = seedRevisionSource('eixo-prova');
  for (const [careerId, number] of [['eixo-prova', 1]] as const) {
    revisions.contents.set(initialRevisionId(careerId), {
      revisionId: initialRevisionId(careerId),
      careerId,
      ...source,
    });
    revisions.revisions.push({
      id: initialRevisionId(careerId),
      careerId,
      number,
      summary: source.summary,
      dayToDay: source.dayToDay,
      totalStages: source.stages.length,
      status: 'published',
      basedOnRevisionId: null,
      sourceMentorTrailId: null,
      publishedBy: null,
      publishedAt: new Date('2026-10-01T12:00:00Z'),
    });
  }
  revisions.contents.set('older', {
    revisionId: 'older',
    careerId: 'eixo-prova',
    ...seedRevisionSource('eixo-perfil'),
  });
  revisions.contents.set('cloud-revision', {
    revisionId: 'cloud-revision',
    careerId: 'eixo-perfil',
    ...seedRevisionSource('eixo-perfil'),
  });
  const drafts = new CatalogDrafts(
    new FakeContentRepository(testCareers),
    revisions,
    new FakeCatalogAdminRepository(),
    new FakeCatalogDraftRepository(),
  );
  return { drafts, database: fakeDatabase() };
}

it('starts from the current revision when none is asked for', async () => {
  const { drafts, database } = setup();
  const base = await database.transaction((tx) => drafts.baseFor(tx, 'eixo-prova', null));
  expect(base.basedOnRevisionId).toBe(initialRevisionId('eixo-prova'));
  expect(base.document).toEqual(seedCareerDocument('eixo-prova'));
});

it('starts from the revision asked for', async () => {
  const { drafts, database } = setup();
  const base = await database.transaction((tx) => drafts.baseFor(tx, 'eixo-prova', 'older'));
  expect(base.basedOnRevisionId).toBe('older');
  expect(base.document).toEqual(seedCareerDocument('eixo-perfil'));
});

it('starts empty for a career that has no revision yet', async () => {
  const { drafts, database } = setup();
  await expect(
    database.transaction((tx) => drafts.baseFor(tx, 'simulado-adaptativo', null)),
  ).resolves.toEqual({
    document: { summary: '', dayToDay: [], stages: [] },
    basedOnRevisionId: null,
  });
});

it('answers career_not_found and revision_not_found', async () => {
  const { drafts, database } = setup();
  await expect(
    database.transaction((tx) => drafts.baseFor(tx, 'nope', null)),
  ).rejects.toMatchObject({ status: 404, code: 'career_not_found' });
  await expect(
    database.transaction((tx) => drafts.baseFor(tx, 'eixo-prova', 'ghost')),
  ).rejects.toMatchObject({ status: 404, code: 'revision_not_found' });
  await expect(
    database.transaction((tx) => drafts.baseFor(tx, 'eixo-prova', 'cloud-revision')),
  ).rejects.toMatchObject({ status: 404, code: 'revision_not_found' });
});
