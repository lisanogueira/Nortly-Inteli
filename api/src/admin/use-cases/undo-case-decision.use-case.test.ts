import { adminCasesKit, caseActor } from '../../../test/admin-cases-setup';
import { RecordingAccessCache, committingDatabase } from '../../../test/fakes/access-cache';
import { reportOf } from '../../../test/moderation-setup';
import type { CaseDecisionBody } from '../dtos/admin-case.dto';
import { DecideCaseUseCase } from './decide-case.use-case';
import { UndoCaseDecisionUseCase } from './undo-case-decision.use-case';

const reason = 'Conteúdo ofensivo à comunidade';

async function setup() {
  const kit = adminCasesKit();
  const events: string[] = [];
  const accessCache = new RecordingAccessCache(events);
  await kit.addActor();
  kit.access.sanctions.addUser('author-1');
  kit.removals.add({ type: 'post', id: 'post-1' });
  const record = await kit.database.transaction((tx) =>
    kit.cases.moderation.open(tx, reportOf(), kit.clock.now()),
  );
  const decide = new DecideCaseUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.cases.moderation,
    kit.cases.decisions,
    kit.effects,
    kit.access.access,
    kit.details,
    accessCache,
  );
  const undo = new UndoCaseDecisionUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.cases.decisions,
    kit.effects,
    kit.access.access,
    kit.details,
    accessCache,
  );
  const decideIt = (body: CaseDecisionBody) =>
    decide.execute({ caseId: record.id, body, idempotencyKey: 'decide-key-01', actor: caseActor });
  const undoIt = (decisionId: string, version: number, key = 'undo-key-0001') =>
    undo.execute({
      caseId: record.id,
      body: { decisionId, version },
      idempotencyKey: key,
      actor: caseActor,
    });
  return { ...kit, record, decideIt, undoIt, events };
}

it('restores the removed content and reopens the case', async () => {
  const { decideIt, undoIt, removals } = await setup();
  const decided = await decideIt({ action: 'remove', reason, version: 1 });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).not.toBeNull();
  const detail = await undoIt(decided.undo?.decisionId ?? '', decided.version);
  expect(detail).toMatchObject({ status: 'open', resolution: null, version: 3, undo: null });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).toBeNull();
  expect(detail.decisions.map((decision) => decision.action)).toEqual(['undo', 'remove']);
  expect(detail.allowedActions).toEqual(['ignore', 'remove', 'suspend']);
});

it('lifts the suspension created by the decision and restores the content', async () => {
  const { decideIt, undoIt, access, clock, removals } = await setup();
  const decided = await decideIt({ action: 'suspend', reason, removeContent: true, version: 1 });
  await undoIt(decided.undo?.decisionId ?? '', decided.version);
  await expect(access.access.state(access.tx, 'author-1', clock.now())).resolves.toEqual({
    status: 'open',
  });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).toBeNull();
});

it('does not lift a suspension that a ban already replaced', async () => {
  const { decideIt, undoIt, access, clock } = await setup();
  const decided = await decideIt({ action: 'suspend', reason, removeContent: false, version: 1 });
  await access.access.ban(
    access.tx,
    {
      userId: 'author-1',
      reason: 'Banimento posterior',
      caseId: null,
      actorId: 'founder',
      expectedVersion: null,
    },
    clock.now(),
  );
  await undoIt(decided.undo?.decisionId ?? '', decided.version);
  await expect(access.access.state(access.tx, 'author-1', clock.now())).resolves.toEqual({
    status: 'banned',
  });
});

it('keeps a purged post gone', async () => {
  const { decideIt, undoIt, removals } = await setup();
  const decided = await decideIt({ action: 'remove', reason, version: 1 });
  const content = removals.get({ type: 'post', id: 'post-1' });
  if (content) content.text = '';
  await undoIt(decided.undo?.decisionId ?? '', decided.version);
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).not.toBeNull();
});

it('answers 409 undo_expired outside the window', async () => {
  const { decideIt, undoIt, clock } = await setup();
  const decided = await decideIt({ action: 'ignore', reason, version: 1 });
  clock.advance(10 * 60_000 + 1);
  await expect(undoIt(decided.undo?.decisionId ?? '', decided.version)).rejects.toMatchObject({
    status: 409,
    code: 'undo_expired',
  });
});

it('records the undo event and replays the stored answer', async () => {
  const { decideIt, undoIt, audits } = await setup();
  const decided = await decideIt({ action: 'remove', reason, version: 1 });
  const first = await undoIt(decided.undo?.decisionId ?? '', decided.version);
  const second = await undoIt(decided.undo?.decisionId ?? '', decided.version);
  expect(second).toEqual(first);
  expect(audits.events.filter((event) => event.action === 'case.decision_undone')).toHaveLength(1);
});

it('invalidates the cached access after lifting the suspension, once committed', async () => {
  const { decideIt, undoIt, events } = await setup();
  const decided = await decideIt({ action: 'suspend', reason, removeContent: false, version: 1 });
  events.length = 0;
  await undoIt(decided.undo?.decisionId ?? '', decided.version);
  expect(events).toEqual(['commit', 'invalidate:author-1']);
});

it('leaves the cached access alone when the undone decision had no suspension', async () => {
  const { decideIt, undoIt, events } = await setup();
  const decided = await decideIt({ action: 'ignore', reason, version: 1 });
  events.length = 0;
  await undoIt(decided.undo?.decisionId ?? '', decided.version);
  expect(events).toEqual(['commit']);
});
