import { communityKit } from '../../../test/community-setup';

it('lists the newest first with reply counts and skips closed authors', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const first = await kit.publishPost.execute('ana', { text: 'Primeiro', tag: 'duvida' });
  kit.clock.advance(60_000);
  const second = await kit.publishPost.execute('bia', { text: 'Segundo', tag: 'duvida' });
  await kit.replyToPost.execute('bia', first.id, { text: 'Resposta' });
  const feed = await kit.listPosts.execute('ana');
  expect(feed.posts.map((post) => post.id)).toEqual([second.id, first.id]);
  expect(feed.posts.map((post) => post.replyCount)).toEqual([0, 1]);
  kit.posts.closedAuthors.add('bia');
  kit.identityRepository.people.delete('bia');
  const afterClose = await kit.listPosts.execute('ana');
  expect(afterClose.posts.map((post) => post.id)).toEqual([first.id]);
});

describe('moderation', () => {
  async function scene() {
    const kit = communityKit();
    kit.addPerson('ana', 'Ana');
    kit.addPerson('bia', 'Bia');
    kit.addPerson('caio', 'Caio');
    const byBia = await kit.publishPost.execute('bia', { text: 'Da Bia', tag: 'duvida' });
    const byCaio = await kit.publishPost.execute('caio', { text: 'Do Caio', tag: 'duvida' });
    await kit.replyToPost.execute('bia', byCaio.id, { text: 'Resposta da Bia' });
    await kit.replyToPost.execute('ana', byCaio.id, { text: 'Resposta da Ana' });
    return { kit, byBia, byCaio };
  }

  it('drops blocked authors and their replies from the counts', async () => {
    const { kit, byCaio } = await scene();
    await kit.blockPerson.execute('ana', { userId: 'bia' });
    const feed = await kit.listPosts.execute('ana');
    expect(feed.posts.map((post) => post.id)).toEqual([byCaio.id]);
    expect(feed.posts[0]?.replyCount).toBe(1);
    const other = await kit.listPosts.execute('caio');
    expect(other.posts).toHaveLength(2);
    expect(other.posts.find((post) => post.id === byCaio.id)?.replyCount).toBe(2);
  });

  it('hides reported posts only for the reporter', async () => {
    const { kit, byBia } = await scene();
    kit.reports.targets.add(`post:${byBia.id}`);
    await kit.reportContent.execute('ana', {
      targetType: 'post',
      targetId: byBia.id,
      reason: 'spam',
    });
    const anaFeed = await kit.listPosts.execute('ana');
    expect(anaFeed.posts.map((post) => post.id)).not.toContain(byBia.id);
    const caioFeed = await kit.listPosts.execute('caio');
    expect(caioFeed.posts.map((post) => post.id)).toContain(byBia.id);
  });

  it('fills the page with visible posts when a blocked person wrote the latest ones', async () => {
    const kit = communityKit();
    kit.addPerson('ana', 'Ana');
    kit.addPerson('bia', 'Bia');
    kit.addPerson('caio', 'Caio');
    const older = await kit.publishPost.execute('caio', { text: 'Do Caio', tag: 'duvida' });
    for (let index = 0; index < 51; index += 1) {
      kit.clock.advance(1000);
      await kit.publishPost.execute('bia', { text: `Spam ${String(index)}`, tag: 'duvida' });
    }
    await kit.blockPerson.execute('ana', { userId: 'bia' });
    const feed = await kit.listPosts.execute('ana');
    expect(feed.posts.map((post) => post.id)).toEqual([older.id]);
  });
});
