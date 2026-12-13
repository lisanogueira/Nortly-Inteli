import { isReplyVisible, postVisibility } from './visibility';

const none = {
  blockedUserIds: new Set<string>(),
  posts: new Set<string>(),
  replies: new Set<string>(),
};

const post = { id: 'p1', authorId: 'bia', removed: false };

it('shows a plain post', () => {
  expect(postVisibility(post, none)).toBe('visible');
});

it('hides a post by a blocked author', () => {
  expect(postVisibility(post, { ...none, blockedUserIds: new Set(['bia']) })).toBe('hidden');
});

it('hides a reported post', () => {
  expect(postVisibility(post, { ...none, posts: new Set(['p1']) })).toBe('hidden');
});

it('reports a removed post as removed', () => {
  expect(postVisibility({ ...post, removed: true }, none)).toBe('removed');
});

it('prefers hidden over removed', () => {
  expect(postVisibility({ ...post, removed: true }, { ...none, posts: new Set(['p1']) })).toBe(
    'hidden',
  );
});

it('hides replies by blocked authors and reported replies', () => {
  const reply = { id: 'r1', authorId: 'bia' };
  expect(isReplyVisible(reply, none)).toBe(true);
  expect(isReplyVisible(reply, { ...none, blockedUserIds: new Set(['bia']) })).toBe(false);
  expect(isReplyVisible(reply, { ...none, replies: new Set(['r1']) })).toBe(false);
});
