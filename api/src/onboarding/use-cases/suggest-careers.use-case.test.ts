import { trailKit } from '../../../test/trail-setup';
import { SuggestCareersUseCase } from './suggest-careers.use-case';

it('suggests the published careers that match the answers', async () => {
  const kit = trailKit();
  const useCase = new SuggestCareersUseCase(kit.database, kit.content);
  const { suggestions } = await useCase.execute([{ questionId: 'd2', optionId: 'd2-a' }]);
  expect(suggestions[0]).toEqual({ careerId: 'eixo-perfil', reasons: ['Opção d2-a'] });
  expect(suggestions.map((suggestion) => suggestion.careerId)).not.toContain('simulado-adaptativo');
});
