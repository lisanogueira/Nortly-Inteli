import { idleTx } from '../../test/fakes/database';
import { settingsKit } from '../../test/settings-setup';
import { AppError } from '../common/app-error';

const at = new Date('2026-10-25T10:00:00Z');

it('lets a feature through while its flag is enabled', async () => {
  const { flags } = settingsKit();
  await expect(flags.require(idleTx, 'interview')).resolves.toBeUndefined();
});

it('answers 403 feature_disabled with the feature when the flag is off', async () => {
  const { flags, flagRepository } = settingsKit();
  flagRepository.disable('room_creation');
  const error = await flags.require(idleTx, 'room_creation').catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({
    status: 403,
    code: 'feature_disabled',
    details: { feature: 'room_creation' },
  });
});

it('lists the flags in catalog order', async () => {
  const { flags } = settingsKit();
  const list = await flags.list(idleTx);
  expect(list.map((flag) => flag.key)).toEqual(['resume_analysis', 'interview', 'room_creation']);
});

it('changes a flag and bumps its version', async () => {
  const { flags } = settingsKit();
  const outcome = await flags.change(
    idleTx,
    'interview',
    { enabled: false, expectedVersion: 1, actorId: 'founder' },
    at,
  );
  expect(outcome.before).toMatchObject({ enabled: true, version: 1 });
  expect(outcome.after).toMatchObject({
    enabled: false,
    version: 2,
    updatedAt: at,
    updatedBy: 'founder',
  });
});

it('answers 409 stale_version with the current version and status', async () => {
  const { flags } = settingsKit();
  await flags.change(idleTx, 'interview', { enabled: false, expectedVersion: 1, actorId: 'f' }, at);
  await expect(
    flags.change(idleTx, 'interview', { enabled: true, expectedVersion: 1, actorId: 'f' }, at),
  ).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'disabled' },
  });
});

it('answers 404 flag_not_found for a flag that was never stored', async () => {
  const { flags, flagRepository } = settingsKit();
  flagRepository.flags.clear();
  await expect(
    flags.change(idleTx, 'interview', { enabled: false, expectedVersion: 1, actorId: 'f' }, at),
  ).rejects.toMatchObject({ status: 404, code: 'flag_not_found' });
});
