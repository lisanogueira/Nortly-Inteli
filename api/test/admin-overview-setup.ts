import { StudyDays, XpLedger } from '../src/progress';
import { adminUsersKit } from './admin-users-setup';
import { FakeStudyActivityRepository } from './fakes/study-activity-repository';
import { FakeXpEventRepository } from './fakes/xp-event-repository';

export function adminOverviewKit() {
  const base = adminUsersKit();
  const studyActivities = new FakeStudyActivityRepository();
  const studyDays = new StudyDays(studyActivities, new XpLedger(new FakeXpEventRepository()));
  return { ...base, studyActivities, studyDays };
}
