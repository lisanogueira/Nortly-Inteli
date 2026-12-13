import { testCareers } from '../../test/catalog-data';
import { FakeContentRepository } from '../../test/fakes/content-repository';
import { trailKit } from '../../test/trail-setup';
import type { CareerOutline } from '../content';
import { Trails } from './trails';

const at = new Date('2026-10-21T15:00:00Z');

it('asks for onboarding when the user has no enrollment', async () => {
  const { database, trails } = trailKit();
  await expect(database.transaction((tx) => trails.require(tx, 'u1'))).rejects.toMatchObject({
    status: 409,
    code: 'onboarding_required',
  });
  await expect(database.transaction((tx) => trails.load(tx, 'u1'))).resolves.toBeNull();
});

it('loads the enrolled career with a fresh trail state', async () => {
  const { database, trails } = trailKit();
  await database.transaction((tx) => trails.enroll(tx, 'u1', 'eixo-prova', at));
  const loaded = await database.transaction((tx) => trails.require(tx, 'u1'));
  expect(loaded.career.id).toBe('eixo-prova');
  expect(loaded.state.nextTask?.id).toBe('be-t1');
  await expect(database.transaction((tx) => trails.careerIdOf(tx, 'u1'))).resolves.toBe(
    'eixo-prova',
  );
});

it('advances the trail from the recorded attempts', async () => {
  const { attempts, database, trails } = trailKit();
  await database.transaction((tx) => trails.enroll(tx, 'u1', 'eixo-prova', at));
  attempts.pass('u1', 'be-t1');
  const loaded = await database.transaction((tx) => trails.require(tx, 'u1'));
  expect(loaded.state.nextTask?.id).toBe('be-t2');
});

it('keeps enrollments of other users out', async () => {
  const { database, trails } = trailKit();
  await database.transaction((tx) => trails.enroll(tx, 'u1', 'eixo-perfil', at));
  await expect(database.transaction((tx) => trails.careerIdOf(tx, 'u2'))).resolves.toBeNull();
});

it('follows the current revision and keeps the progress of the same lineage', async () => {
  const kit = trailKit();
  const newer: CareerOutline[] = testCareers.map((career) =>
    career.id === 'eixo-prova'
      ? {
          ...career,
          revisionId: 'revision-new',
          stages: career.stages.map((stage) => ({
            ...stage,
            id: `new-${stage.id}`,
            tasks: stage.tasks.map((task) => ({
              ...task,
              id: `new-${task.id}`,
              stageId: `new-${stage.id}`,
            })),
          })),
        }
      : career,
  );
  const trails = new Trails(new FakeContentRepository(newer), kit.enrollments, kit.attempts);
  await kit.database.transaction((tx) => trails.enroll(tx, 'u1', 'eixo-prova', at));
  kit.attempts.pass('u1', 'be-t1');
  const loaded = await kit.database.transaction((tx) => trails.require(tx, 'u1'));
  expect(loaded.career.revisionId).toBe('revision-new');
  expect(loaded.state.stages[0]?.tasks.map((task) => [task.task.id, task.status])).toEqual([
    ['new-be-t1', 'done'],
    ['new-be-t2', 'current'],
  ]);
});
