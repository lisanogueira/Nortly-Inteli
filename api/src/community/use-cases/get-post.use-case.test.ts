import { communityKit } from '../../../test/community-setup';

it('returns the post with its replies', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const post = await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  await kit.replyToPost.execute('bia', post.id, { text: 'Olá' });
  const detail = await kit.getPost.execute('ana', post.id);
  expect(detail).toMatchObject({ visibility: 'visible', post: { id: post.id, replyCount: 1 } });
  if (detail.visibility === 'visible') {
    expect(detail.replies.map((reply) => reply.author.name)).toEqual(['Bia']);
  }
});

it('answers not found for an unknown post', async () => {
  const kit = communityKit();
  await expect(kit.getPost.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'post_not_found',
  });
});

it('reports a removed post and keeps its replies', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const post = await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  await kit.replyToPost.execute('bia', post.id, { text: 'Olá' });
  const stored = kit.posts.posts[0];
  if (stored) stored.removed = true;
  const detail = await kit.getPost.execute('bia', post.id);
  expect(detail.visibility).toBe('removed');
  if (detail.visibility === 'removed') expect(detail.replies).toHaveLength(1);
});

describe('moderation', () => {
  async function scene() {
    const kit = communityKit();
    kit.addPerson('ana', 'Ana');
    kit.addPerson('bia', 'Bia');
    kit.addPerson('caio', 'Caio');
    const post = await kit.publishPost.execute('caio', { text: 'Oi', tag: 'duvida' });
    const reply = await kit.replyToPost.execute('bia', post.id, { text: 'Da Bia' });
    await kit.replyToPost.execute('ana', post.id, { text: 'Da Ana' });
    return { kit, post, reply };
  }

  it('hides the whole post when its author is blocked', async () => {
    const { kit, post } = await scene();
    await kit.blockPerson.execute('ana', { userId: 'caio' });
    expect(await kit.getPost.execute('ana', post.id)).toEqual({ visibility: 'hidden' });
    expect((await kit.getPost.execute('bia', post.id)).visibility).toBe('visible');
  });

  it('hides a reported post only for the reporter', async () => {
    const { kit, post } = await scene();
    kit.reports.targets.add(`post:${post.id}`);
    await kit.reportContent.execute('ana', {
      targetType: 'post',
      targetId: post.id,
      reason: 'spam',
    });
    expect(await kit.getPost.execute('ana', post.id)).toEqual({ visibility: 'hidden' });
    expect((await kit.getPost.execute('caio', post.id)).visibility).toBe('visible');
  });

  it('filters blocked and reported replies and adjusts the count', async () => {
    const { kit, post, reply } = await scene();
    await kit.blockPerson.execute('caio', { userId: 'bia' });
    const forCaio = await kit.getPost.execute('caio', post.id);
    if (forCaio.visibility !== 'visible') throw new Error('expected a visible post');
    expect(forCaio.replies.map((r) => r.author.name)).toEqual(['Ana']);
    expect(forCaio.post.replyCount).toBe(1);
    kit.reports.targets.add(`reply:${reply.id}`);
    await kit.reportContent.execute('ana', {
      targetType: 'reply',
      targetId: reply.id,
      reason: 'spam',
    });
    const forAna = await kit.getPost.execute('ana', post.id);
    if (forAna.visibility !== 'visible') throw new Error('expected a visible post');
    expect(forAna.replies.map((r) => r.author.name)).toEqual(['Ana']);
  });
});
