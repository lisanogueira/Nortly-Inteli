import { aiToolsKit } from '../../../test/ai-tools-setup';
import { FakeInterviewRepository } from '../../../test/fakes/interview-repository';
import { trailKit } from '../../../test/trail-setup';
import { StartInterviewUseCase } from './start-interview.use-case';

function build() {
  const kit = aiToolsKit();
  const trail = trailKit();
  const interviews = new FakeInterviewRepository();
  interviews.questions.set(
    'eixo-prova',
    Array.from({ length: 7 }, (_, index) => ({
      id: `q${index + 1}`,
      prompt: `Pergunta ${index + 1}`,
    })),
  );
  const useCase = new StartInterviewUseCase(
    kit.database,
    kit.flags,
    trail.trails,
    kit.planUsage,
    interviews,
    kit.clock,
  );
  return { ...kit, trail, interviews, useCase };
}

it('starts a session with five questions without consuming', async () => {
  const { useCase, trail, interviews, usages, clock } = build();
  trail.enrollments.enrollments.set('u1', 'eixo-prova');
  const view = await useCase.execute('u1');
  expect(view).toMatchObject({ maxAnswerSeconds: 90, maxMinutes: 10 });
  expect(view.questions.map((question) => question.id)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5']);
  expect(interviews.sessions).toMatchObject([
    {
      id: view.id,
      userId: 'u1',
      questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
      startedAt: clock.now(),
    },
  ]);
  expect(usages.rows).toEqual([]);
});

it('replaces the previous pending session', async () => {
  const { useCase, trail, interviews } = build();
  trail.enrollments.enrollments.set('u1', 'eixo-prova');
  const first = await useCase.execute('u1');
  const second = await useCase.execute('u1');
  expect(interviews.sessions.map((session) => session.id)).toEqual([second.id]);
  expect(first.id).not.toBe(second.id);
});

it('requires onboarding', async () => {
  const { useCase } = build();
  await expect(useCase.execute('u1')).rejects.toMatchObject({
    status: 409,
    code: 'onboarding_required',
  });
});

it('refuses a career without questions', async () => {
  const { useCase, trail } = build();
  trail.enrollments.enrollments.set('u1', 'eixo-perfil');
  await expect(useCase.execute('u1')).rejects.toMatchObject({
    status: 409,
    code: 'no_interview_questions',
  });
});

it('refuses when the limit is reached', async () => {
  const { useCase, trail, usages, interviews, clock } = build();
  trail.enrollments.enrollments.set('u1', 'eixo-prova');
  usages.rows.push({ id: 'x', userId: 'u1', tool: 'interview', occurredAt: clock.now() });
  await expect(useCase.execute('u1')).rejects.toMatchObject({
    status: 403,
    code: 'ai_limit_reached',
  });
  expect(interviews.sessions).toEqual([]);
});

it('refuses a new interview while the flag is off and creates no session', async () => {
  const { useCase, trail, interviews, flagRepository } = build();
  trail.enrollments.enrollments.set('u1', 'eixo-prova');
  flagRepository.disable('interview');
  await expect(useCase.execute('u1')).rejects.toMatchObject({
    status: 403,
    code: 'feature_disabled',
    details: { feature: 'interview' },
  });
  expect(interviews.sessions).toEqual([]);
});
