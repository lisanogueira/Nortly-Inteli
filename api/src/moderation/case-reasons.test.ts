import { emptyReasons, topReason, withReason } from './case-reasons';

it('counts a reason without touching the others', () => {
  const reasons = withReason(withReason(emptyReasons(), 'spam'), 'spam');
  expect(reasons).toEqual({ spam: 2, offensive: 0, misinformation: 0, inappropriate: 0, other: 0 });
});

it('picks the most reported reason and falls back to other', () => {
  expect(topReason(emptyReasons())).toBe('other');
  const reasons = withReason(withReason(withReason(emptyReasons(), 'offensive'), 'spam'), 'spam');
  expect(topReason(reasons)).toBe('spam');
});
