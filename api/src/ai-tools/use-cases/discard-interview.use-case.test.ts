import { fakeDatabase } from '../../../test/fakes/database';
import { FakeInterviewRepository } from '../../../test/fakes/interview-repository';
import { DiscardInterviewUseCase } from './discard-interview.use-case';

function session(id: string, userId: string, completedAt: Date | null) {
  return {
    id,
    userId,
    questionIds: ['q1'],
    startedAt: new Date(),
    completedAt,
    score: null,
    suggestions: null,
  };
}

it('deletes only the pending session of the user', async () => {
  const interviews = new FakeInterviewRepository();
  interviews.sessions.push(
    session('mine', 'u1', null),
    session('theirs', 'u2', null),
    session('done', 'u1', new Date()),
  );
  const useCase = new DiscardInterviewUseCase(fakeDatabase(), interviews);
  await useCase.execute('u1', 'mine');
  await useCase.execute('u1', 'theirs');
  await useCase.execute('u1', 'done');
  await useCase.execute('u1', 'missing');
  expect(interviews.sessions.map((row) => row.id)).toEqual(['theirs', 'done']);
});
