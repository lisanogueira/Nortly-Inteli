import { communityKit } from '../../test/community-setup';
import { CommunityEraser } from './community-eraser';

const at = new Date('2026-10-22T10:00:00Z');

async function setup() {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const anaPost = await kit.publishPost.execute('ana', { text: 'Da Ana', tag: 'duvida' });
  const biaPost = await kit.publishPost.execute('bia', { text: 'Da Bia', tag: 'duvida' });
  await kit.replyToPost.execute('bia', anaPost.id, { text: 'Resposta da Bia' });
  await kit.replyToPost.execute('ana', biaPost.id, { text: 'Resposta da Ana' });
  await kit.likePost.execute('ana', biaPost.id);
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  await kit.blockPerson.execute('bia', { userId: 'ana' });
  kit.reports.targets.add(`post:${biaPost.id}`);
  await kit.reportContent.execute('ana', {
    targetType: 'post',
    targetId: biaPost.id,
    reason: 'spam',
  });
  const eraser = new CommunityEraser(kit.posts, kit.replies, kit.reports, kit.blocks);
  return { kit, eraser, anaPost, biaPost };
}

it('removes the posts, keeps the replies of others and drops what the member did', async () => {
  const { kit, eraser, anaPost, biaPost } = await setup();
  await kit.database.transaction((tx) => eraser.eraseMember(tx, 'ana', at));
  const removed = kit.posts.posts.find((post) => post.id === anaPost.id);
  expect(removed).toMatchObject({ removed: true, text: '' });
  expect(kit.posts.posts.find((post) => post.id === biaPost.id)?.removed).toBe(false);
  expect(kit.replies.replies.map((reply) => reply.authorId)).toEqual(['bia']);
  expect(kit.posts.posts.find((post) => post.id === biaPost.id)?.likedBy.size).toBe(0);
  expect(kit.reports.reports).toEqual([]);
  expect(kit.blocks.blocks).toEqual([]);
});
