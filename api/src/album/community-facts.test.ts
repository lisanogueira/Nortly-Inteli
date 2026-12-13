import { addRoom, roomsKit } from '../../test/rooms-setup';
import { LiveCommunityFacts } from './community-facts';

function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  return { kit, facts: new LiveCommunityFacts(kit.facts, kit.publisher) };
}

it('starts with no community activity', async () => {
  const { kit, facts } = setup();
  await expect(kit.database.transaction((tx) => facts.factsOf(tx, 'ana'))).resolves.toEqual({
    joinedStudyRoom: false,
    publishedPost: false,
  });
});

it('sees a published post', async () => {
  const { kit, facts } = setup();
  await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  const result = await kit.database.transaction((tx) => facts.factsOf(tx, 'ana'));
  expect(result).toEqual({ joinedStudyRoom: false, publishedPost: true });
});

it('sees a visit to a study room', async () => {
  const { kit, facts } = setup();
  await addRoom(kit, 'live', 'bia', -10);
  await kit.joinRoom.execute('ana', 'live');
  const result = await kit.database.transaction((tx) => facts.factsOf(tx, 'ana'));
  expect(result).toEqual({ joinedStudyRoom: true, publishedPost: false });
});
