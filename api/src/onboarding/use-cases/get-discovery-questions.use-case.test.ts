import { trailKit } from '../../../test/trail-setup';
import { GetDiscoveryQuestionsUseCase } from './get-discovery-questions.use-case';

it('serves discovery questions without weights', async () => {
  const kit = trailKit();
  const { questions } = await new GetDiscoveryQuestionsUseCase(kit.database, kit.content).execute();
  expect(questions).toHaveLength(2);
  expect(JSON.stringify(questions)).not.toContain('weights');
  expect(questions[0]?.options[0]).toEqual({ id: 'd1-a', label: 'Opção d1-a' });
});
