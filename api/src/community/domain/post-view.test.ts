import { toPostView, toReplyView } from './post-view';

const author = {
  id: 'a',
  name: 'Ana',
  isMentor: false,
  isMe: true,
  careerId: 'eixo-perfil',
  avatarUrl: null,
};
const createdAt = new Date('2026-10-21T10:00:00Z');

it('maps a post record to the public view', () => {
  const record = {
    id: 'p1',
    authorId: 'a',
    text: 'Oi',
    tag: 'duvida',
    stickerId: 'welcome',
    createdAt,
    removed: false,
    likes: 2,
    likedByViewer: true,
  };
  expect(toPostView(record, author, 3)).toEqual({
    id: 'p1',
    author,
    text: 'Oi',
    tag: 'duvida',
    sticker: 'welcome',
    createdAt: '2026-10-21T10:00:00.000Z',
    likes: 2,
    liked: true,
    replyCount: 3,
  });
});

it('maps a reply record to the public view', () => {
  const record = {
    id: 'r1',
    postId: 'p1',
    authorId: 'a',
    text: 'Ok',
    createdAt,
    likes: 1,
    likedByViewer: false,
  };
  expect(toReplyView(record, author)).toEqual({
    id: 'r1',
    author,
    text: 'Ok',
    createdAt: '2026-10-21T10:00:00.000Z',
    likes: 1,
    liked: false,
  });
});
