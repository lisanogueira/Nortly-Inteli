import { billingKit } from '../../test/billing-setup';
import { MeteredAiUsageFacts } from './ai-usage-facts';

it('maps used tools to sticker facts', async () => {
  const kit = billingKit();
  const facts = new MeteredAiUsageFacts(kit.planUsage);
  const none = await kit.database.transaction((tx) => facts.factsOf(tx, 'u1'));
  expect(none).toEqual({ usedResume: false, usedInterview: false });
  await kit.usages.record(undefined, {
    id: 'x1',
    userId: 'u1',
    tool: 'resume',
    occurredAt: kit.clock.now(),
  });
  const some = await kit.database.transaction((tx) => facts.factsOf(tx, 'u1'));
  expect(some).toEqual({ usedResume: true, usedInterview: false });
});
