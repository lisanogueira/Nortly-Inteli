import { CatalogViews } from '../src/admin/catalog-views';
import { IdempotencyLedger } from '../src/audit/idempotency-ledger';
import { CatalogDrafts } from '../src/content/catalog-drafts';
import { CatalogLineage } from '../src/content/catalog-lineage';
import { CatalogPublisher } from '../src/content/catalog-publisher';
import { initialRevisionId } from '../src/content/domain/initial-revision';
import { auditKit } from './audit-setup';
import { testCareers } from './catalog-data';
import { seedRevisionSource } from './catalog-document';
import { FakeCatalogAdminRepository } from './fakes/catalog-admin-repository';
import { FakeCatalogDraftRepository } from './fakes/catalog-draft-repository';
import { FakeCatalogRevisionRepository } from './fakes/catalog-revision-repository';
import { FakeCatalogWriterRepository } from './fakes/catalog-writer-repository';
import { FakeClock } from './fakes/clock';
import { FakeContentRepository } from './fakes/content-repository';
import { fakeDatabase } from './fakes/database';
import { FakeIdempotencyRepository } from './fakes/idempotency-repository';
import { FakeStaffMemberRepository } from './fakes/staff-member-repository';

export const catalogActor = { id: 'staff-founder', role: 'founder', requestId: 'req-1' };

export function catalogKit() {
  const audit = auditKit();
  const clock = new FakeClock(new Date('2026-10-26T15:00:00Z'));
  const database = fakeDatabase();
  const content = new FakeContentRepository(testCareers);
  const revisions = new FakeCatalogRevisionRepository();
  const drafts = new FakeCatalogDraftRepository();
  const admin = new FakeCatalogAdminRepository();
  const members = new FakeStaffMemberRepository();
  const writer = new FakeCatalogWriterRepository((row) =>
    revisions.revisions.push({ ...row, status: 'published' }),
  );
  writer.users.add('mentor-1');
  const lineage = new CatalogLineage(writer, revisions);
  const publisher = new CatalogPublisher(writer, drafts, lineage);
  const views = new CatalogViews(members, lineage);
  const catalogDrafts = new CatalogDrafts(content, revisions, admin, drafts);
  const idempotencyLedger = new IdempotencyLedger(new FakeIdempotencyRepository(), clock);

  async function addFounder(name = 'Fundadora'): Promise<void> {
    await members.insert(null, {
      id: catalogActor.id,
      email: 'fundadora@nortly.dev',
      name,
      role: 'founder',
      createdAt: clock.now(),
    });
  }

  function addBackEndRevision(): string {
    const id = initialRevisionId('eixo-prova');
    const source = seedRevisionSource('eixo-prova');
    revisions.contents.set(id, { revisionId: id, careerId: 'eixo-prova', ...source });
    revisions.revisions.push({
      id,
      careerId: 'eixo-prova',
      number: 1,
      summary: source.summary,
      dayToDay: source.dayToDay,
      totalStages: source.stages.length,
      status: 'published',
      basedOnRevisionId: null,
      sourceMentorTrailId: null,
      publishedBy: null,
      publishedAt: new Date('2026-10-01T12:00:00Z'),
    });
    admin.careers.push({
      id: 'eixo-prova',
      name: 'Back-end',
      published: true,
      position: 1,
      currentRevision: { id, number: 1, publishedAt: new Date('2026-10-01T12:00:00Z') },
      enrolledCount: 3,
      openDrafts: 0,
    });
    return id;
  }

  return {
    audit,
    audits: audit.audits,
    auditTrail: audit.auditTrail,
    clock,
    database,
    content,
    revisions,
    drafts,
    admin,
    members,
    views,
    catalogDrafts,
    writer,
    publisher,
    idempotencyLedger,
    addFounder,
    addBackEndRevision,
  };
}
