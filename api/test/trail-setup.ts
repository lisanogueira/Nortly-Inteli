import { Trails } from '../src/trail/trails';
import { FakeClock } from './fakes/clock';
import { FakeContentRepository } from './fakes/content-repository';
import { fakeDatabase } from './fakes/database';
import { FakeEnrollmentRepository } from './fakes/enrollment-repository';
import { FakeRecommendationFeedbackRepository } from './fakes/recommendation-feedback-repository';
import { FakeTaskAttemptRepository } from './fakes/task-attempt-repository';
import { moderationKit } from './moderation-setup';

export function trailKit() {
  const content = new FakeContentRepository();
  const enrollments = new FakeEnrollmentRepository();
  const attempts = new FakeTaskAttemptRepository();
  const feedback = new FakeRecommendationFeedbackRepository();
  const clock = new FakeClock(new Date('2026-10-21T15:00:00Z'));
  const database = fakeDatabase();
  const trails = new Trails(content, enrollments, attempts);
  const cases = moderationKit();
  return { cases, content, enrollments, attempts, feedback, clock, database, trails };
}
