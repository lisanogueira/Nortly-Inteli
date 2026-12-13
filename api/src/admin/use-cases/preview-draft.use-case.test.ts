import { catalogActor } from '../../../test/catalog-admin-setup';
import { draftKit } from '../../../test/catalog-draft-setup';
import { PreviewDraftUseCase } from './preview-draft.use-case';

it('projects the saved document without the answer key', async () => {
  const kit = await draftKit();
  const preview = await new PreviewDraftUseCase(kit.database, kit.drafts).execute('draft-1');
  expect(preview.stages[0]).toMatchObject({ number: 1, title: 'Aritmética, proporção e lógica' });
  expect(JSON.stringify(preview)).not.toContain('correct');
});

it('previews incomplete content as it is', async () => {
  const kit = await draftKit({ summary: '', dayToDay: [], stages: [] });
  await expect(
    new PreviewDraftUseCase(kit.database, kit.drafts).execute('draft-1'),
  ).resolves.toEqual({ summary: '', dayToDay: [], stages: [] });
});

it('does not write anything and answers 404 for missing or discarded drafts', async () => {
  const kit = await draftKit();
  const useCase = new PreviewDraftUseCase(kit.database, kit.drafts);
  await useCase.execute('draft-1');
  expect(kit.drafts.drafts[0]?.version).toBe(1);
  expect(kit.audits.events).toEqual([]);
  await expect(useCase.execute('ghost')).rejects.toMatchObject({ code: 'draft_not_found' });
  await kit.drafts.close(null, {
    id: 'draft-1',
    expectedVersion: 1,
    by: catalogActor.id,
    at: kit.clock.now(),
  });
  await expect(useCase.execute('draft-1')).rejects.toMatchObject({ code: 'draft_not_found' });
});
