import { allowedCaseActions } from './case-actions';

const open = { status: 'open' as const, authorId: 'a1' };

it('allows ignore, remove and suspend on content of a known author', () => {
  expect(allowedCaseActions({ ...open, targetType: 'post' }, true)).toEqual([
    'ignore',
    'remove',
    'suspend',
  ]);
});

it('does not remove a member and does not suspend the mentor of a recommendation', () => {
  expect(allowedCaseActions({ ...open, targetType: 'member' }, true)).toEqual([
    'ignore',
    'suspend',
  ]);
  expect(allowedCaseActions({ ...open, targetType: 'recommendation' }, true)).toEqual([
    'ignore',
    'remove',
  ]);
});

it('only allows ignore when the target is unavailable or the author is forgotten', () => {
  expect(allowedCaseActions({ ...open, targetType: 'post' }, false)).toEqual(['ignore']);
  expect(allowedCaseActions({ status: 'open', targetType: 'post', authorId: null }, true)).toEqual([
    'ignore',
    'remove',
  ]);
});

it('allows nothing on a resolved case', () => {
  expect(allowedCaseActions({ ...open, status: 'resolved', targetType: 'post' }, true)).toEqual([]);
});
