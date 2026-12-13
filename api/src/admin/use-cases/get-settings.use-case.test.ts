import { adminSettingsKit } from '../../../test/admin-settings-setup';
import { idleTx } from '../../../test/fakes/database';
import { GetSettingsUseCase } from './get-settings.use-case';

function setup() {
  const kit = adminSettingsKit();
  return {
    ...kit,
    useCase: new GetSettingsUseCase(kit.database, kit.flags, kit.partners, kit.notices),
  };
}

it('lists the three flags with label, detail and version', async () => {
  const { useCase } = setup();
  const settings = await useCase.execute();
  expect(settings.flags.map((flag) => [flag.key, flag.enabled, flag.version])).toEqual([
    ['resume_analysis', true, 1],
    ['interview', true, 1],
    ['room_creation', true, 1],
  ]);
  expect(settings.flags[0]?.label).toBe('Análise de currículo');
  expect(settings.flags[0]?.detail.length).toBeGreaterThan(0);
  expect(settings.partners).toEqual([]);
  expect(settings.notices).toEqual([]);
});

it('lists partners with their material count and notices with their status', async () => {
  const { useCase, partners, notices, clock } = setup();
  await partners.create(idleTx, { name: 'Alura', url: 'https://alura.com.br' }, clock.now());
  await notices.create(
    idleTx,
    { title: 'Aviso', text: 'Texto do aviso', actorId: 'f' },
    clock.now(),
  );
  const settings = await useCase.execute();
  expect(settings.partners).toEqual([
    expect.objectContaining({ name: 'Alura', active: true, materials: 0, version: 1 }),
  ]);
  expect(settings.notices).toEqual([
    expect.objectContaining({ title: 'Aviso', status: 'draft', publishedAt: null }),
  ]);
});
