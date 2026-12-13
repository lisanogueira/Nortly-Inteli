import type { ApplicationDecision, ApplicationDecisionInput } from '../src/mentorship';
import { MentorTrailDecisions } from '../src/mentorship/mentor-trail-decisions';
import { MentorTrailReviews } from '../src/mentorship/mentor-trail-reviews';
import { Mentors } from '../src/mentorship/mentors';
import { MentorshipDecisions } from '../src/mentorship/mentorship-decisions';
import { MentorshipReviews } from '../src/mentorship/mentorship-reviews';
import { MentorshipStates } from '../src/mentorship/mentorship-states';
import { auditKit } from './audit-setup';
import { FakeClock } from './fakes/clock';
import { FakeContentRepository } from './fakes/content-repository';
import { fakeDatabase } from './fakes/database';
import { FakeMentorTrailDecisionRepository } from './fakes/mentor-trail-decision-repository';
import { FakeMentorTrailRepository } from './fakes/mentor-trail-repository';
import { FakeMentorshipDecisionRepository } from './fakes/mentorship-decision-repository';
import { FakeMentorshipRepository } from './fakes/mentorship-repository';
import { notificationsKit } from './notifications-setup';
import { profileKit } from './profile-setup';

export const application = {
  linkedinUrl: 'linkedin.com/in/ana-souza',
  jobTitle: 'Analista',
  reason: 'Quero ajudar quem começa.',
  consent: true as const,
};

export const testDecisionActor = { id: 'staff-reviewer', role: 'reviewer', requestId: null };

export const fullChecklist = {
  linkedinMatches: true,
  roleConfirmed: true,
  motivationAdequate: true,
};

export function decisionFor(
  userId: string,
  decision: ApplicationDecision,
  version: number,
): ApplicationDecisionInput {
  return {
    userId,
    decision,
    version,
    actor: testDecisionActor,
    checklist: decision === 'verified' ? fullChecklist : null,
    reason: decision === 'refused' ? 'Perfil sem experiência na área' : null,
  };
}

export function mentorshipKit() {
  const profile = profileKit();
  const audit = auditKit();
  const notifications = notificationsKit();
  const mentorships = new FakeMentorshipRepository();
  const trails = new FakeMentorTrailRepository();
  const decisionRows = new FakeMentorshipDecisionRepository();
  const trailDecisionRows = new FakeMentorTrailDecisionRepository();
  const content = new FakeContentRepository();
  const clock = new FakeClock(new Date('2026-10-21T15:00:00Z'));
  const database = fakeDatabase();
  return {
    ...profile,
    mentorships,
    trails,
    decisionRows,
    trailDecisionRows,
    content,
    clock,
    database,
    notifications,
    audits: audit.audits,
    auditTrail: audit.auditTrail,
    mentors: new Mentors(mentorships, trails),
    decisions: new MentorshipDecisions(
      mentorships,
      trails,
      decisionRows,
      audit.auditTrail,
      notifications.notifier,
    ),
    trailDecisions: new MentorTrailDecisions(
      trails,
      trailDecisionRows,
      audit.auditTrail,
      notifications.notifier,
    ),
    trailReviews: new MentorTrailReviews(trails, trailDecisionRows),
    reviews: new MentorshipReviews(mentorships, decisionRows),
    states: new MentorshipStates(clock, mentorships, profile.profiles, decisionRows),
  };
}
