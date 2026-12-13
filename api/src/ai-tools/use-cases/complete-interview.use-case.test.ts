import { aiToolsKit } from '../../../test/ai-tools-setup';
import { FakeInterviewRepository } from '../../../test/fakes/interview-repository';
import { DurationInterviewEvaluator } from '../services/duration-interview-evaluator';
import { CompleteInterviewUseCase } from './complete-interview.use-case';

function build() {
  const kit = aiToolsKit();
  const interviews = new FakeInterviewRepository();
  interviews.sessions.push({
    id: 's1',
    userId: 'u1',
    questionIds: ['q1', 'q2'],
    startedAt: kit.clock.now(),
    completedAt: null,
    score: null,
    suggestions: null,
  });
  const useCase = new CompleteInterviewUseCase(
    kit.database,
    kit.planUsage,
    new DurationInterviewEvaluator(),
    interviews,
    kit.clock,
  );
  return { ...kit, interviews, useCase };
}

it('does not complete a session of another user', async () => {
  const kit = build();
  const at = kit.clock.now();
  await expect(
    kit.interviews.complete(null, 'u2', 's1', { score: 10, suggestions: [], at }),
  ).resolves.toBe(false);
  expect(kit.interviews.sessions[0]?.completedAt).toBeNull();
});

function answer(questionId: string, durationSeconds = 30) {
  return { questionId, durationSeconds, autoSent: false, repeats: 0 };
}

it('completes the session and consumes one interview use', async () => {
  const { useCase, interviews, usages, clock } = build();
  const view = await useCase.execute('u1', 's1', [answer('q1'), answer('q2')]);
  expect(view).toMatchObject({ id: 's1', score: 64, createdAt: clock.now().toISOString() });
  expect(interviews.sessions[0]).toMatchObject({ score: 64, completedAt: clock.now() });
  expect(usages.rows).toMatchObject([{ userId: 'u1', tool: 'interview' }]);
});

it('refuses a missing or foreign session', async () => {
  const { useCase } = build();
  await expect(useCase.execute('u1', 'nope', [answer('q1')])).rejects.toMatchObject({
    status: 404,
    code: 'interview_not_found',
  });
  await expect(useCase.execute('u2', 's1', [answer('q1')])).rejects.toMatchObject({
    code: 'interview_not_found',
  });
});

it.each([
  ['empty', []],
  ['unknown question', [answer('other')]],
  ['repeated question', [answer('q1'), answer('q1')]],
])('refuses %s answers', async (_name, answers) => {
  const { useCase, usages } = build();
  await expect(useCase.execute('u1', 's1', answers)).rejects.toMatchObject({
    status: 422,
    code: 'invalid_answers',
  });
  expect(usages.rows).toEqual([]);
});

it('keeps the session pending when the limit is reached', async () => {
  const { useCase, interviews, usages, clock } = build();
  usages.rows.push({ id: 'x', userId: 'u1', tool: 'interview', occurredAt: clock.now() });
  await expect(useCase.execute('u1', 's1', [answer('q1')])).rejects.toMatchObject({
    status: 403,
    code: 'ai_limit_reached',
  });
  expect(interviews.sessions[0]?.completedAt).toBeNull();
});

it('refuses when another completion wins the race', async () => {
  const { useCase, interviews } = build();
  vi.spyOn(interviews, 'complete').mockResolvedValue(false);
  await expect(useCase.execute('u1', 's1', [answer('q1')])).rejects.toMatchObject({
    status: 404,
    code: 'interview_not_found',
  });
});
