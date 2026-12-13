import { moderationKit, reportOf } from '../../../test/moderation-setup';
import { PurgeEvidenceUseCase } from './purge-evidence.use-case';

const day = 86_400_000;

function setup() {
  const kit = moderationKit();
  const open = (id: string) =>
    kit.database.transaction((tx) =>
      kit.moderation.open(tx, reportOf({ target: { type: 'post', id } }), kit.clock.now()),
    );
  const resolve = (caseId: string, at: Date) =>
    kit.database.transaction((tx) =>
      kit.decisions.decide(
        tx,
        {
          caseId,
          version: 1,
          action: 'ignore',
          resolution: 'ignored',
          reason: 'Sem infração',
          actorId: 'staff-1',
          sanctionId: null,
        },
        at,
      ),
    );
  return { ...kit, open, resolve, useCase: new PurgeEvidenceUseCase(kit.database, kit.moderation) };
}

it('purges only evidence of cases resolved more than thirty days ago', async () => {
  const { useCase, open, resolve, repository, clock } = setup();
  const old = await open('old');
  const recent = await open('recent');
  await resolve(old.id, new Date(clock.now().getTime() - 31 * day));
  await resolve(recent.id, new Date(clock.now().getTime() - 29 * day));
  await expect(useCase.execute(clock.now())).resolves.toBe(1);
  const byId = (id: string) => repository.cases.find((row) => row.id === id);
  expect(byId(old.id)).toMatchObject({ evidence: null, evidencePurgedAt: clock.now() });
  expect(byId(recent.id)?.evidence).not.toBeNull();
});

it('never purges an open case, however old', async () => {
  const { useCase, open, repository, clock } = setup();
  const record = await open('p1');
  await expect(useCase.execute(new Date(clock.now().getTime() + 400 * day))).resolves.toBe(0);
  expect(repository.cases.find((row) => row.id === record.id)?.evidence).not.toBeNull();
});

it('is safe to run twice', async () => {
  const { useCase, open, resolve, clock } = setup();
  const record = await open('p1');
  await resolve(record.id, new Date(clock.now().getTime() - 40 * day));
  await expect(useCase.execute(clock.now())).resolves.toBe(1);
  await expect(useCase.execute(clock.now())).resolves.toBe(0);
});
