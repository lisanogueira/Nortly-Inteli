import { trailKit } from '../../../test/trail-setup';
import { ListOnboardingCareersUseCase } from './list-onboarding-careers.use-case';

async function careers() {
  const kit = trailKit();
  return (await new ListOnboardingCareersUseCase(kit.database, kit.content).execute()).careers;
}

it('lists published careers with stage previews and the first task', async () => {
  const backEnd = (await careers()).find((career) => career.id === 'eixo-prova');
  expect(backEnd?.firstTask).toEqual({ id: 'be-t1', title: 'Tarefa be-t1', minutes: 6, xp: 30 });
  expect(backEnd?.stages.map((stage) => [stage.index, stage.tasks.length])).toEqual([
    [1, 2],
    [2, 2],
  ]);
});

it('shows unpublished careers without stages or first task', async () => {
  expect((await careers()).find((career) => career.id === 'simulado-adaptativo')).toMatchObject({
    published: false,
    totalStages: 6,
    stages: [],
    firstTask: null,
  });
});
