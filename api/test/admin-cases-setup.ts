import { CaseDetails } from '../src/admin/case-details';
import { CaseEffects } from '../src/admin/case-effects';
import { ContentRemoval } from '../src/community/content-removal';
import { RecommendationModeration } from '../src/trail/recommendation-moderation';
import { accountAccessKit } from './account-access-setup';
import { adminMentorshipKit } from './admin-setup';
import { FakeContentRemovalRepository } from './fakes/content-removal-repository';
import { FakeRecommendationVisibilityRepository } from './fakes/recommendation-visibility-repository';
import { moderationKit } from './moderation-setup';

export const caseActor = { id: 'staff-reviewer', role: 'reviewer' as const, requestId: 'req-1' };

export const founderActor = { id: 'staff-founder', role: 'founder' as const, requestId: 'req-2' };

export function adminCasesKit() {
  const base = adminMentorshipKit();
  const cases = moderationKit();
  const access = accountAccessKit();
  const details = new CaseDetails(cases.moderation, access.access, base.members);
  const removals = new FakeContentRemovalRepository();
  const visibility = new FakeRecommendationVisibilityRepository();
  const effects = new CaseEffects(
    new ContentRemoval(removals),
    new RecommendationModeration(visibility),
  );
  return { ...base, cases, access, details, removals, visibility, effects };
}
