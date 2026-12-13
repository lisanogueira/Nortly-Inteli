import { trailKit } from '../../../test/trail-setup';
import { CheckAnswerUseCase } from './check-answer.use-case';

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  return { ...kit, useCase: new CheckAnswerUseCase(kit.database, kit.trails, kit.content) };
}

it('confirms a correct answer and explains it', async () => {
  const { useCase } = await setup();
  await expect(
    useCase.execute('u1', 'be-t1', { questionId: 'be-t1-q1', optionId: 'be-t1-q1-o2' }),
  ).resolves.toEqual({
    correct: true,
    correctOptionId: 'be-t1-q1-o2',
    explanation: 'Explicação 1 de be-t1',
  });
});

it('flags a wrong answer and reveals the right option', async () => {
  const { useCase } = await setup();
  await expect(
    useCase.execute('u1', 'be-t1', { questionId: 'be-t1-q1', optionId: 'be-t1-q1-o1' }),
  ).resolves.toMatchObject({ correct: false, correctOptionId: 'be-t1-q1-o2' });
});

it('refuses a locked task before revealing anything', async () => {
  const { useCase } = await setup();
  await expect(
    useCase.execute('u1', 'be-t2', { questionId: 'be-t2-q1', optionId: 'be-t2-q1-o2' }),
  ).rejects.toMatchObject({ status: 409, code: 'task_locked' });
});

it('rejects an unknown question and an option of another question', async () => {
  const { useCase } = await setup();
  await expect(
    useCase.execute('u1', 'be-t1', { questionId: 'be-t1-q9', optionId: 'be-t1-q9-o1' }),
  ).rejects.toMatchObject({ status: 422, code: 'question_not_found' });
  await expect(
    useCase.execute('u1', 'be-t1', { questionId: 'be-t1-q1', optionId: 'be-t1-q2-o1' }),
  ).rejects.toMatchObject({ status: 422, code: 'option_not_found' });
});

it('hides tasks of other careers', async () => {
  const { useCase } = await setup();
  await expect(
    useCase.execute('u1', 'cl-t1', { questionId: 'cl-t1-q1', optionId: 'cl-t1-q1-o1' }),
  ).rejects.toMatchObject({ code: 'task_not_found' });
});
