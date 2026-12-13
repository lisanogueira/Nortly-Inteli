import { FakeWaitlistRepository } from '../../../test/fakes/waitlist-repository';
import { trailKit } from '../../../test/trail-setup';
import { JoinWaitlistUseCase } from './join-waitlist.use-case';

function setup() {
  const kit = trailKit();
  const waitlist = new FakeWaitlistRepository();
  return {
    waitlist,
    useCase: new JoinWaitlistUseCase(kit.database, kit.clock, kit.content, waitlist),
  };
}

it('records a logged user once', async () => {
  const { useCase, waitlist } = setup();
  await useCase.execute('simulado-adaptativo', 'u1');
  await useCase.execute('simulado-adaptativo', 'u1');
  expect(waitlist.entries).toHaveLength(1);
  expect(waitlist.entries[0]).toMatchObject({ careerId: 'simulado-adaptativo', userId: 'u1' });
});

it('accepts an anonymous visitor without recording anything', async () => {
  const { useCase, waitlist } = setup();
  await useCase.execute('simulado-adaptativo', null);
  expect(waitlist.entries).toHaveLength(0);
});

it('rejects an unknown career', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('nope', 'u1')).rejects.toMatchObject({
    status: 404,
    code: 'career_not_found',
  });
});

it('rejects a career that is already published', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('eixo-prova', 'u1')).rejects.toMatchObject({
    status: 409,
    code: 'career_published',
  });
});
