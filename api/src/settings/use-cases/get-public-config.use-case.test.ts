import { fakeDatabase, idleTx } from '../../../test/fakes/database';
import { settingsKit } from '../../../test/settings-setup';
import { GetPublicConfigUseCase } from './get-public-config.use-case';

const at = new Date('2026-10-25T10:00:00Z');

function build() {
  const kit = settingsKit();
  return { ...kit, useCase: new GetPublicConfigUseCase(fakeDatabase(), kit.notices) };
}

it('answers a null notice when none is published', async () => {
  const { useCase, notices } = build();
  await notices.create(idleTx, { title: 'Rascunho', text: 'Ainda não', actorId: 'f' }, at);
  await expect(useCase.execute()).resolves.toEqual({ notice: null });
});

it('shows only the published notice with the public fields', async () => {
  const { useCase, notices } = build();
  const notice = await notices.create(
    idleTx,
    { title: 'Manutenção', text: 'Voltamos em breve', actorId: 'f' },
    at,
  );
  await notices.publish(idleTx, notice.id, 1, at);
  const config = await useCase.execute();
  expect(config).toEqual({
    notice: {
      id: notice.id,
      title: 'Manutenção',
      text: 'Voltamos em breve',
      publishedAt: at.toISOString(),
    },
  });
  expect(Object.keys(config)).toEqual(['notice']);
});
