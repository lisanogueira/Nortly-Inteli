import { aiToolsKit } from '../../../test/ai-tools-setup';
import { GetAiUsageUseCase } from './get-ai-usage.use-case';

it('reports the free usage of the current month', async () => {
  const kit = aiToolsKit();
  kit.usages.rows.push({ id: 'a', userId: 'u1', tool: 'resume', occurredAt: kit.clock.now() });
  const useCase = new GetAiUsageUseCase(kit.database, kit.planUsage, kit.clock);
  expect(await useCase.execute('u1')).toEqual({
    tier: 'free',
    limit: 1,
    resume: { used: 1, remaining: 0 },
    interview: { used: 0, remaining: 1 },
  });
});
