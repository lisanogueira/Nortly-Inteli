import { catalogKit } from '../../../test/catalog-admin-setup';
import { seedCareerDocument } from '../../../test/catalog-document';
import { GetCatalogCareerUseCase } from './get-catalog-career.use-case';

async function setup() {
  const kit = catalogKit();
  await kit.addFounder();
  const revisionId = kit.addBackEndRevision();
  kit.admin.revisionCounts.set(revisionId, 3);
  const useCase = new GetCatalogCareerUseCase(
    kit.database,
    kit.admin,
    kit.revisions,
    kit.drafts,
    kit.views,
  );
  return { ...kit, revisionId, useCase };
}

it('shows revisions with enrolled counts and the publisher name', async () => {
  const { useCase, revisions, revisionId } = await setup();
  const first = revisions.revisions[0];
  if (!first) throw new Error('fixture');
  first.publishedBy = 'staff-founder';
  const detail = await useCase.execute('eixo-prova');
  expect(detail.revisions).toEqual([
    {
      id: revisionId,
      number: 1,
      status: 'published',
      publishedAt: '2026-10-01T12:00:00.000Z',
      publishedBy: { id: 'staff-founder', name: 'Fundadora' },
      enrolledCount: 3,
    },
  ]);
  expect(detail).toMatchObject({ id: 'eixo-prova', enrolledCount: 3, drafts: [] });
});

it('lists only the open drafts with recalculated issues', async () => {
  const { useCase, drafts, clock } = await setup();
  const base = {
    careerId: 'eixo-prova',
    basedOnRevisionId: null,
    sourceMentorTrailId: null,
    createdBy: 'staff-founder',
    at: clock.now(),
  };
  await drafts.insert(null, { id: 'd-full', ...base, content: seedCareerDocument('eixo-prova') });
  await drafts.insert(null, {
    id: 'd-empty',
    ...base,
    content: { summary: '', dayToDay: [], stages: [] },
  });
  await drafts.insert(null, { id: 'd-gone', ...base, content: seedCareerDocument('eixo-prova') });
  await drafts.close(null, {
    id: 'd-gone',
    expectedVersion: 1,
    by: 'staff-founder',
    at: clock.now(),
  });
  const detail = await useCase.execute('eixo-prova');
  expect(detail.drafts.map((draft) => draft.id).sort()).toEqual(['d-empty', 'd-full']);
  const full = detail.drafts.find((draft) => draft.id === 'd-full');
  const empty = detail.drafts.find((draft) => draft.id === 'd-empty');
  expect(full).toMatchObject({ issues: [], version: 1, updatedBy: { name: 'Fundadora' } });
  expect(empty?.issues.map((issue) => issue.code).sort()).toEqual([
    'required',
    'required',
    'stages_count',
  ]);
});

it('answers career_not_found', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('ghost')).rejects.toMatchObject({
    status: 404,
    code: 'career_not_found',
  });
});
