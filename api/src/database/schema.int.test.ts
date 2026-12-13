import {
  applyMigration,
  createEmptyDatabase,
  migrateBefore,
  migrationNamed,
  runSql,
} from '../../test/migrations';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { isId, newId } from '../common/ids';
import { DatabaseService } from './database.service';

let db: TestDatabase;
let service: DatabaseService;

beforeEach(async () => {
  db = await createTestDatabase();
  service = new DatabaseService({ DATABASE_URL: db.url });
});

afterEach(async () => {
  await service.end();
  await db.drop();
});

function newUser(email: string) {
  return { id: newId(), email, name: 'A', provider: 'email' as const };
}

it('rejects an email that is not lowercase and trimmed', async () => {
  await expect(
    service.transaction((tx) => tx.user.create({ data: newUser('Ana@Nortly.dev') })),
  ).rejects.toThrow();
  await expect(
    service.transaction((tx) => tx.user.create({ data: newUser(' ana@nortly.dev') })),
  ).rejects.toThrow();
});

it('allows one identity per provider and user only', async () => {
  const user = await service.transaction((tx) => tx.user.create({ data: newUser('a@nortly.dev') }));
  await service.transaction((tx) =>
    tx.oAuthIdentity.create({
      data: { id: newId(), userId: user.id, provider: 'google', subject: 's1' },
    }),
  );
  await expect(
    service.transaction((tx) =>
      tx.oAuthIdentity.create({
        data: { id: newId(), userId: user.id, provider: 'google', subject: 's2' },
      }),
    ),
  ).rejects.toThrow();
  await expect(
    service.transaction((tx) =>
      tx.oAuthIdentity.create({
        data: { id: newId(), userId: user.id, provider: 'github', subject: 's2' },
      }),
    ),
  ).resolves.toBeDefined();
});

it('indexes the user foreign keys', async () => {
  const rows = await service.transaction(
    (tx) =>
      tx.$queryRaw<{ indexdef: string }[]>`
      select indexdef from pg_indexes
      where tablename in ('oauth_identities', 'refresh_tokens', 'password_reset_tokens')`,
  );
  const defs = rows.map((row) => row.indexdef).join('\n');
  expect(defs).toMatch(/refresh_tokens.*\(user_id\)/);
  expect(defs).toMatch(/password_reset_tokens.*\(user_id\)/);
});

it('indexes every foreign key column', async () => {
  const missing = await service.transaction(
    (tx) =>
      tx.$queryRaw<{ table: string; column: string }[]>`
    select c.conrelid::regclass::text as table, a.attname as column
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f'
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
    order by 1, 2`,
  );
  expect(missing).toEqual([]);
});

function newStaff(email: string, googleSubject: string | null = null) {
  return {
    id: newId(),
    email,
    name: 'Equipe',
    role: 'founder' as const,
    status: 'active' as const,
    googleSubject,
    createdAt: new Date(),
  };
}

function newStaffSession(memberId: string, tokenHash: string) {
  const now = new Date();
  return {
    id: newId(),
    memberId,
    tokenHash,
    csrfTokenHash: newId(),
    stage: 'mfa_pending' as const,
    lastActivityAt: now,
    absoluteExpiresAt: now,
    createdAt: now,
  };
}

it('keeps staff emails unique and normalized', async () => {
  await service.transaction((tx) => tx.staffMember.create({ data: newStaff('eq@nortly.dev') }));
  await expect(
    service.transaction((tx) => tx.staffMember.create({ data: newStaff('eq@nortly.dev') })),
  ).rejects.toThrow();
  await expect(
    service.transaction((tx) => tx.staffMember.create({ data: newStaff('Eq2@Nortly.dev') })),
  ).rejects.toThrow();
});

it('keeps the staff Google subject unique', async () => {
  await service.transaction((tx) =>
    tx.staffMember.create({ data: newStaff('a@nortly.dev', 'g-1') }),
  );
  await service.transaction((tx) => tx.staffMember.create({ data: newStaff('b@nortly.dev') }));
  await expect(
    service.transaction((tx) => tx.staffMember.create({ data: newStaff('c@nortly.dev', 'g-1') })),
  ).rejects.toThrow();
});

it('keeps staff session and invite token hashes unique', async () => {
  const member = await service.transaction((tx) =>
    tx.staffMember.create({ data: newStaff('a@nortly.dev') }),
  );
  await service.transaction((tx) =>
    tx.staffSession.create({ data: newStaffSession(member.id, 'hash-1') }),
  );
  await expect(
    service.transaction((tx) =>
      tx.staffSession.create({ data: newStaffSession(member.id, 'hash-1') }),
    ),
  ).rejects.toThrow();
  const invite = {
    email: 'novo@nortly.dev',
    role: 'reviewer' as const,
    tokenHash: 'invite-1',
    createdBy: member.id,
    createdAt: new Date(),
    expiresAt: new Date(),
  };
  await service.transaction((tx) => tx.staffInvite.create({ data: { id: newId(), ...invite } }));
  await expect(
    service.transaction((tx) => tx.staffInvite.create({ data: { id: newId(), ...invite } })),
  ).rejects.toThrow();
});

it('keys idempotency records by member and key', async () => {
  const [ana, bia] = await service.transaction((tx) =>
    Promise.all([
      tx.staffMember.create({ data: newStaff('ana@nortly.dev') }),
      tx.staffMember.create({ data: newStaff('bia@nortly.dev') }),
    ]),
  );
  const record = (memberId: string, key: string) => ({
    memberId,
    key,
    scope: 'mentorship.decide',
    payloadHash: 'p',
    response: { ok: true },
    createdAt: new Date(),
  });
  await service.transaction((tx) => tx.idempotencyRecord.create({ data: record(ana.id, 'k-1') }));
  await expect(
    service.transaction((tx) => tx.idempotencyRecord.create({ data: record(ana.id, 'k-1') })),
  ).rejects.toThrow();
  await expect(
    service.transaction((tx) => tx.idempotencyRecord.create({ data: record(ana.id, 'k-2') })),
  ).resolves.toBeDefined();
  await expect(
    service.transaction((tx) => tx.idempotencyRecord.create({ data: record(bia.id, 'k-1') })),
  ).resolves.toBeDefined();
  const keys = await service.transaction(
    (tx) =>
      tx.$queryRaw<{ column: string }[]>`
      select a.attname as column
      from pg_index i
      join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
      where i.indrelid = 'idempotency_records'::regclass and i.indisprimary
      order by array_position(i.indkey, a.attnum)`,
  );
  expect(keys.map((row) => row.column)).toEqual(['member_id', 'key']);
});

it('stores audit events and outbox mail with defaults', async () => {
  const event = await service.transaction((tx) =>
    tx.auditEvent.create({
      data: {
        id: newId(),
        action: 'staff.bootstrapped',
        targetType: 'staff',
        targetId: newId(),
        at: new Date(),
      },
    }),
  );
  expect(event.actorId).toBeNull();
  const mail = await service.transaction((tx) =>
    tx.mailOutbox.create({
      data: { id: newId(), to: 'novo@nortly.dev', subject: 's', text: 't', createdAt: new Date() },
    }),
  );
  expect(mail).toMatchObject({ status: 'pending', attempts: 0, lastError: null, sentAt: null });
});

it('backfills one application per existing mentorship', async () => {
  const legacy = await createEmptyDatabase();
  const legacyService = new DatabaseService({ DATABASE_URL: legacy.url });
  try {
    const migration = migrationNamed('mentorship_history');
    await migrateBefore(legacy.url, migration);
    await runSql(
      legacy.url,
      `insert into users (id, email, name, provider, updated_at) values
         ('u1', 'ana@nortly.dev', 'Ana', 'email', now()),
         ('u2', 'bia@nortly.dev', 'Bia', 'email', now()),
         ('u3', 'caio@nortly.dev', 'Caio', 'email', now());
       insert into mentorships (user_id, status, job_title, reason, linkedin_url, submitted_at, decided_at) values
         ('u1', 'pending', 'Analista', 'Quero ajudar', 'linkedin.com/in/ana', '2026-10-01T12:00:00Z', null),
         ('u2', 'refused', 'Dev', 'Quero mentorar', 'linkedin.com/in/bia', '2026-09-01T12:00:00Z', '2026-09-03T12:00:00Z');`,
    );
    await applyMigration(legacy.url, migration);
    const rows = await legacyService.transaction((tx) =>
      tx.mentorship.findMany({ orderBy: { userId: 'asc' }, include: { currentApplication: true } }),
    );
    expect(rows.map((row) => [row.userId, row.version])).toEqual([
      ['u1', 1],
      ['u2', 1],
    ]);
    for (const row of rows) {
      expect(row.currentApplication).toMatchObject({
        userId: row.userId,
        status: row.status,
        jobTitle: row.jobTitle,
        reason: row.reason,
        linkedinUrl: row.linkedinUrl,
        submittedAt: row.submittedAt,
        decidedAt: row.decidedAt,
      });
      expect(isId(row.currentApplicationId ?? '')).toBe(true);
    }
    const counts = await legacyService.transaction((tx) =>
      Promise.all([tx.mentorshipApplication.count(), tx.mentorshipDecision.count()]),
    );
    expect(counts).toEqual([2, 0]);
  } finally {
    await legacyService.end();
    await legacy.drop();
  }
});

it('links each undo to a single compensated decision', async () => {
  const user = await service.transaction((tx) => tx.user.create({ data: newUser('a@nortly.dev') }));
  const application = await service.transaction((tx) =>
    tx.mentorshipApplication.create({
      data: {
        id: newId(),
        userId: user.id,
        jobTitle: 'Dev',
        reason: 'Quero ajudar',
        linkedinUrl: 'linkedin.com/in/a',
        status: 'verified',
        submittedAt: new Date(),
      },
    }),
  );
  const decision = (kind: 'verified' | 'undo', compensatesId: string | null) => ({
    id: newId(),
    userId: user.id,
    applicationId: application.id,
    decision: kind,
    actorId: newId(),
    resultingVersion: 2,
    compensatesId,
    decidedAt: new Date(),
  });
  const verified = await service.transaction((tx) =>
    tx.mentorshipDecision.create({ data: decision('verified', null) }),
  );
  await service.transaction((tx) =>
    tx.mentorshipDecision.create({ data: decision('undo', verified.id) }),
  );
  await expect(
    service.transaction((tx) =>
      tx.mentorshipDecision.create({ data: decision('undo', verified.id) }),
    ),
  ).rejects.toThrow();
});

it('accepts the mentorship notification kind', async () => {
  const user = await service.transaction((tx) => tx.user.create({ data: newUser('a@nortly.dev') }));
  const row = await service.transaction((tx) =>
    tx.notification.create({
      data: {
        id: newId(),
        userId: user.id,
        kind: 'mentorship',
        title: 'Candidatura aprovada',
        body: 'Você agora é mentor verificado',
        dedupeKey: 'mentorship-decision:1',
        createdAt: new Date(),
      },
    }),
  );
  expect(row.kind).toBe('mentorship');
});

it('starts every existing mentor trail at version 1', async () => {
  const legacy = await createEmptyDatabase();
  const legacyService = new DatabaseService({ DATABASE_URL: legacy.url });
  try {
    const migration = migrationNamed('mentor_trail_decisions');
    await migrateBefore(legacy.url, migration);
    await runSql(
      legacy.url,
      `insert into users (id, email, name, provider, updated_at) values
         ('u1', 'ana@nortly.dev', 'Ana', 'email', now());
       insert into careers (id, name, published, summary, day_to_day, total_stages, position) values
         ('eixo-perfil', 'Cloud', true, 'Resumo', '{}', 0, 1);
       insert into mentor_trails (id, mentor_id, name, career_id, steps, status, submitted_at, decided_at) values
         ('t1', 'u1', 'Trilha A', 'eixo-perfil', '{"A"}', 'review', '2026-10-01T12:00:00Z', null),
         ('t2', 'u1', 'Trilha B', 'eixo-perfil', '{"B"}', 'approved', '2026-09-01T12:00:00Z', '2026-09-02T12:00:00Z');`,
    );
    await applyMigration(legacy.url, migration);
    const rows = await legacyService.transaction((tx) =>
      Promise.all([
        tx.mentorTrail.findMany({ orderBy: { id: 'asc' } }),
        tx.mentorTrailDecision.count(),
      ]),
    );
    expect(rows[0].map((row) => [row.id, row.status, row.version])).toEqual([
      ['t1', 'review', 1],
      ['t2', 'approved', 1],
    ]);
    expect(rows[1]).toBe(0);
  } finally {
    await legacyService.end();
    await legacy.drop();
  }
});

it('links each trail undo to a single compensated decision', async () => {
  const user = await service.transaction((tx) => tx.user.create({ data: newUser('a@nortly.dev') }));
  const career = await service.transaction((tx) =>
    tx.career.create({
      data: {
        id: 'eixo-perfil',
        name: 'Cloud',
        published: true,
        summary: 'Resumo',
        dayToDay: [],
        totalStages: 0,
        position: 1,
      },
    }),
  );
  const trail = await service.transaction((tx) =>
    tx.mentorTrail.create({
      data: {
        id: newId(),
        mentorId: user.id,
        name: 'Trilha',
        careerId: career.id,
        steps: ['A'],
        status: 'approved',
        submittedAt: new Date(),
      },
    }),
  );
  expect(trail.version).toBe(1);
  const decision = (kind: 'approved' | 'undo', compensatesId: string | null) => ({
    id: newId(),
    trailId: trail.id,
    decision: kind,
    actorId: newId(),
    resultingVersion: 2,
    compensatesId,
    decidedAt: new Date(),
  });
  const approved = await service.transaction((tx) =>
    tx.mentorTrailDecision.create({ data: decision('approved', null) }),
  );
  await service.transaction((tx) =>
    tx.mentorTrailDecision.create({ data: decision('undo', approved.id) }),
  );
  await expect(
    service.transaction((tx) =>
      tx.mentorTrailDecision.create({ data: decision('undo', approved.id) }),
    ),
  ).rejects.toThrow();
});

function newCase(targetId: string, status: 'open' | 'resolved') {
  return {
    id: newId(),
    targetType: 'post' as const,
    targetId,
    status,
    reportCount: 1,
    reasons: { spam: 1 },
    openedAt: new Date(),
    dueAt: new Date(),
  };
}

it('allows a single open moderation case per target', async () => {
  await service.transaction((tx) => tx.moderationCase.create({ data: newCase('p1', 'open') }));
  await expect(
    service.transaction((tx) => tx.moderationCase.create({ data: newCase('p1', 'open') })),
  ).rejects.toThrow();
  await expect(
    service.transaction((tx) => tx.moderationCase.create({ data: newCase('p2', 'open') })),
  ).resolves.toBeDefined();
});

it('keeps resolved moderation cases out of the open case index', async () => {
  await service.transaction((tx) => tx.moderationCase.create({ data: newCase('p1', 'resolved') }));
  await service.transaction((tx) => tx.moderationCase.create({ data: newCase('p1', 'resolved') }));
  await expect(
    service.transaction((tx) => tx.moderationCase.create({ data: newCase('p1', 'open') })),
  ).resolves.toBeDefined();
});

it('links a compensation to a single case decision', async () => {
  const kase = await service.transaction((tx) =>
    tx.moderationCase.create({ data: newCase('p1', 'open') }),
  );
  expect(kase.version).toBe(1);
  const decision = (compensatesId: string | null) => ({
    id: newId(),
    caseId: kase.id,
    action: 'remove',
    reason: 'Motivo da decisao',
    actorId: newId(),
    resultingVersion: 2,
    compensatesId,
    decidedAt: new Date(),
  });
  const first = await service.transaction((tx) =>
    tx.moderationCaseDecision.create({ data: decision(null) }),
  );
  await service.transaction((tx) => tx.moderationCaseDecision.create({ data: decision(first.id) }));
  await expect(
    service.transaction((tx) => tx.moderationCaseDecision.create({ data: decision(first.id) })),
  ).rejects.toThrow();
});

it('starts the admin version at one and drops sanctions with the user', async () => {
  const user = await service.transaction((tx) => tx.user.create({ data: newUser('a@nortly.dev') }));
  expect(user.adminVersion).toBe(1);
  await service.transaction((tx) =>
    tx.accountSanction.create({
      data: {
        id: newId(),
        userId: user.id,
        kind: 'suspension',
        reason: 'Motivo da sancao',
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 86_400_000),
        createdBy: newId(),
      },
    }),
  );
  await service.transaction((tx) => tx.user.delete({ where: { id: user.id } }));
  await expect(service.transaction((tx) => tx.accountSanction.count())).resolves.toBe(0);
});

function newNotice(status: 'draft' | 'published' | 'retired') {
  return {
    id: newId(),
    title: 'Aviso',
    text: 'Texto do aviso',
    status,
    createdBy: newId(),
    createdAt: new Date(),
  };
}

it('starts with the three feature flags enabled', async () => {
  const flags = await service.transaction((tx) =>
    tx.featureFlag.findMany({ orderBy: { key: 'asc' } }),
  );
  expect(flags.map((flag) => [flag.key, flag.enabled, flag.version])).toEqual([
    ['interview', true, 1],
    ['resume_analysis', true, 1],
    ['room_creation', true, 1],
  ]);
});

it('allows a single published global notice', async () => {
  await service.transaction((tx) => tx.globalNotice.create({ data: newNotice('published') }));
  await expect(
    service.transaction((tx) => tx.globalNotice.create({ data: newNotice('published') })),
  ).rejects.toThrow();
  await expect(
    service.transaction((tx) => tx.globalNotice.create({ data: newNotice('draft') })),
  ).resolves.toBeDefined();
  await expect(
    service.transaction((tx) => tx.globalNotice.create({ data: newNotice('retired') })),
  ).resolves.toBeDefined();
});

it('creates a partner active and at version one', async () => {
  const partner = await service.transaction((tx) =>
    tx.partner.create({
      data: {
        id: newId(),
        name: 'Parceiro',
        url: 'https://p.dev',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    }),
  );
  expect(partner.active).toBe(true);
  expect(partner.version).toBe(1);
});
