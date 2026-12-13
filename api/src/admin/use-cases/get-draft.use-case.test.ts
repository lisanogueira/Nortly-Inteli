import { catalogActor } from '../../../test/catalog-admin-setup';
import { draftKit } from '../../../test/catalog-draft-setup';
import { GetDraftUseCase } from './get-draft.use-case';

it('shows the draft with its issues', async () => {
  const kit = await draftKit({ summary: '', dayToDay: [], stages: [] });
  const view = await new GetDraftUseCase(kit.database, kit.drafts, kit.views).execute('draft-1');
  expect(view).toMatchObject({
    id: 'draft-1',
    careerId: 'eixo-prova',
    version: 1,
    updatedBy: { id: catalogActor.id, name: 'Fundadora' },
  });
  expect(view.issues.map((issue) => issue.code).sort()).toEqual([
    'required',
    'required',
    'stages_count',
  ]);
});

it('answers 404 for an unknown or discarded draft', async () => {
  const kit = await draftKit();
  const useCase = new GetDraftUseCase(kit.database, kit.drafts, kit.views);
  await expect(useCase.execute('ghost')).rejects.toMatchObject({
    status: 404,
    code: 'draft_not_found',
  });
  await kit.drafts.close(null, {
    id: 'draft-1',
    expectedVersion: 1,
    by: catalogActor.id,
    at: kit.clock.now(),
  });
  await expect(useCase.execute('draft-1')).rejects.toMatchObject({ code: 'draft_not_found' });
});
