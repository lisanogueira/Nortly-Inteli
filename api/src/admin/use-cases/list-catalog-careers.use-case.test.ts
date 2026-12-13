import { catalogKit } from '../../../test/catalog-admin-setup';
import { ListCatalogCareersUseCase } from './list-catalog-careers.use-case';

it('lists careers by position with revision, enrollments and open drafts', async () => {
  const kit = catalogKit();
  kit.addBackEndRevision();
  kit.admin.careers.push({
    id: 'simulado-adaptativo',
    name: 'Front-end',
    published: false,
    position: 2,
    currentRevision: null,
    enrolledCount: 0,
    openDrafts: 1,
  });
  const result = await new ListCatalogCareersUseCase(kit.database, kit.admin).execute();
  expect(result).toEqual([
    {
      id: 'eixo-prova',
      name: 'Back-end',
      published: true,
      position: 1,
      currentRevision: {
        id: expect.any(String) as string,
        number: 1,
        publishedAt: '2026-10-01T12:00:00.000Z',
      },
      enrolledCount: 3,
      openDrafts: 0,
    },
    {
      id: 'simulado-adaptativo',
      name: 'Front-end',
      published: false,
      position: 2,
      currentRevision: null,
      enrolledCount: 0,
      openDrafts: 1,
    },
  ]);
});
