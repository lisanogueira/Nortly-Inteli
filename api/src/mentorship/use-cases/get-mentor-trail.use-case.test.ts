import { mentorshipKit, testDecisionActor } from '../../../test/mentorship-setup';
import { GetMentorTrailUseCase } from './get-mentor-trail.use-case';

function setup() {
  const kit = mentorshipKit();
  const useCase = new GetMentorTrailUseCase(kit.database, kit.trails, kit.trailDecisionRows);
  const submit = () =>
    kit.trails.create(null, {
      id: 't1',
      mentorId: 'u1',
      name: 'Trilha',
      careerId: 'eixo-perfil',
      steps: ['A'],
      submittedAt: new Date('2026-10-20T12:00:00Z'),
    });
  const decide = (decision: 'approved' | 'adjust' | 'refused', message: string | null) =>
    kit.database.transaction((tx) =>
      kit.trailDecisions.decideTrail(
        tx,
        { trailId: 't1', decision, message, version: 1, actor: testDecisionActor },
        kit.clock.now(),
      ),
    );
  return { ...kit, useCase, submit, decide };
}

const trailView = {
  id: 't1',
  name: 'Trilha',
  career: 'eixo-perfil',
  steps: ['A'],
  submittedAt: '2026-10-20T12:00:00.000Z',
};

it('returns null before any submission', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('u1')).resolves.toEqual({ trail: null, decisionMessage: null });
});

it('returns the latest trail with the career id as career and no message in review', async () => {
  const { useCase, submit } = setup();
  await submit();
  await expect(useCase.execute('u1')).resolves.toEqual({
    trail: { ...trailView, status: 'review' },
    decisionMessage: null,
  });
});

it('shows the staff message on adjust and refused', async () => {
  const { useCase, submit, decide } = setup();
  await submit();
  await decide('adjust', 'Detalhe melhor as etapas');
  await expect(useCase.execute('u1')).resolves.toEqual({
    trail: { ...trailView, status: 'adjust' },
    decisionMessage: 'Detalhe melhor as etapas',
  });
});

it('shows the refusal message', async () => {
  const { useCase, submit, decide } = setup();
  await submit();
  await decide('refused', 'Fora do escopo da carreira');
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    trail: { status: 'refused' },
    decisionMessage: 'Fora do escopo da carreira',
  });
});

it('has no message when approved', async () => {
  const { useCase, submit, decide } = setup();
  await submit();
  await decide('approved', null);
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    trail: { status: 'approved' },
    decisionMessage: null,
  });
});
