import { usageView } from './usage-view';

it('caps the used count at the limit for a paid user', () => {
  expect(usageView({ tier: 'paid', limit: 10, used: { resume: 12, interview: 3 } })).toEqual({
    tier: 'paid',
    limit: 10,
    resume: { used: 10, remaining: 0 },
    interview: { used: 3, remaining: 7 },
  });
});

it('shows the free usage left', () => {
  expect(usageView({ tier: 'free', limit: 1, used: { resume: 0, interview: 1 } })).toEqual({
    tier: 'free',
    limit: 1,
    resume: { used: 0, remaining: 1 },
    interview: { used: 1, remaining: 0 },
  });
});
