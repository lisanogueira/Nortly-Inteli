import { catalogActor, catalogKit } from './catalog-admin-setup';
import { seedCareerDocument } from './catalog-document';

export async function draftKit(content: unknown = seedCareerDocument('eixo-prova')) {
  const kit = catalogKit();
  await kit.addFounder();
  kit.addBackEndRevision();
  const draft = await kit.drafts.insert(null, {
    id: 'draft-1',
    careerId: 'eixo-prova',
    basedOnRevisionId: null,
    sourceMentorTrailId: null,
    content,
    createdBy: catalogActor.id,
    at: kit.clock.now(),
  });
  return { ...kit, draft };
}
