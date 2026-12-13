import { MentorTrailDetails } from '../src/admin/mentor-trail-details';
import { MentorshipDetails } from '../src/admin/mentorship-details';
import { IdempotencyLedger } from '../src/audit/idempotency-ledger';
import { newId } from '../src/common/ids';
import { CatalogDrafts } from '../src/content/catalog-drafts';
import type { ApplicationDecision } from '../src/mentorship';
import { FakeCatalogAdminRepository } from './fakes/catalog-admin-repository';
import { FakeCatalogDraftRepository } from './fakes/catalog-draft-repository';
import { FakeCatalogRevisionRepository } from './fakes/catalog-revision-repository';
import { FakeIdempotencyRepository } from './fakes/idempotency-repository';
import { FakeStaffMemberRepository } from './fakes/staff-member-repository';
import { application, decisionFor, mentorshipKit, testDecisionActor } from './mentorship-setup';

export function adminMentorshipKit() {
  const kit = mentorshipKit();
  const members = new FakeStaffMemberRepository();
  const details = new MentorshipDetails(kit.reviews, members);
  const catalogDraftRows = new FakeCatalogDraftRepository();
  const catalogDrafts = new CatalogDrafts(
    kit.content,
    new FakeCatalogRevisionRepository(),
    new FakeCatalogAdminRepository(),
    catalogDraftRows,
  );
  const trailDetails = new MentorTrailDetails(kit.trailReviews, catalogDrafts, members);
  const idempotency = new FakeIdempotencyRepository();
  const idempotencyLedger = new IdempotencyLedger(idempotency, kit.clock);

  async function addActor(name = 'Revisora'): Promise<void> {
    await members.insert(null, {
      id: testDecisionActor.id,
      email: 'revisora@nortly.dev',
      name,
      role: 'reviewer',
      createdAt: kit.clock.now(),
    });
  }

  async function submit(userId: string, at: Date = kit.clock.now()): Promise<void> {
    await kit.mentorships.submitApplication(null, {
      id: newId(),
      userId,
      jobTitle: application.jobTitle,
      reason: application.reason,
      linkedinUrl: application.linkedinUrl,
      submittedAt: at,
    });
  }

  async function decide(
    userId: string,
    decision: ApplicationDecision,
    at: Date = kit.clock.now(),
  ): Promise<string> {
    const outcome = await kit.database.transaction(async (tx) => {
      const current = await kit.decisions.application(tx, userId);
      return kit.decisions.decideApplication(
        tx,
        decisionFor(userId, decision, current.version),
        at,
      );
    });
    return outcome.decision.id;
  }

  return {
    ...kit,
    members,
    details,
    trailDetails,
    catalogDraftRows,
    catalogDrafts,
    idempotency,
    idempotencyLedger,
    addActor,
    submit,
    decide,
  };
}
