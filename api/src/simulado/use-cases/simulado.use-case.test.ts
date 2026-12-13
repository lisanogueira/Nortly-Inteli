import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeSimuladoRepository } from '../../../test/fakes/simulado-repository';
import { SimuladoUseCase } from './simulado.use-case';

function setup() {
  const repository = new FakeSimuladoRepository();
  const clock = new FakeClock(new Date('2026-12-13T10:00:00Z'));
  const useCase = new SimuladoUseCase(fakeDatabase(), repository, clock);
  return { repository, clock, useCase };
}

async function submitEmpty(useCase: SimuladoUseCase, id: string, block: number) {
  return useCase.submit('ana', id, block, { answers: [], discardedId: null });
}

it('runs four blocks and finishes with a report', async () => {
  const { useCase } = setup();
  const started = await useCase.start('ana');
  if (started.status !== 'running') throw new Error('expected running');
  expect(started.block.questions).toHaveLength(8);
  let view = started;
  for (let block = 1; block <= 4; block += 1) {
    const next = await submitEmpty(useCase, started.id, block);
    if (next.status === 'running') view = next;
    else expect(next.report.blocks).toHaveLength(4);
  }
  expect(view.block.number).toBe(4);
  const list = await useCase.list('ana');
  expect(list.attempts[0]?.score).toBe(0);
});

it('does not let the candidate go back to a closed block', async () => {
  const { useCase } = setup();
  const started = await useCase.start('ana');
  await submitEmpty(useCase, started.id, 1);
  await expect(submitEmpty(useCase, started.id, 1)).rejects.toThrow('no longer open');
});

it('resumes the running attempt instead of starting another', async () => {
  const { useCase } = setup();
  const first = await useCase.start('ana');
  const second = await useCase.start('ana');
  expect(second.id).toBe(first.id);
});

it('finishes the attempt when the 120 minutes are over', async () => {
  const { useCase, clock } = setup();
  const started = await useCase.start('ana');
  clock.advance(121 * 60_000);
  const view = await useCase.get('ana', started.id);
  expect(view.status).toBe('finished');
  const next = await useCase.start('ana');
  expect(next.id).not.toBe(started.id);
});

it('hides attempts from other users', async () => {
  const { useCase } = setup();
  const started = await useCase.start('ana');
  await expect(useCase.get('bia', started.id)).rejects.toThrow('Attempt not found');
});
