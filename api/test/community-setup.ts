import { newId } from '../src/common/ids';
import { Authors } from '../src/community/authors';
import { MentorViews } from '../src/community/mentor-views';
import { Moderation } from '../src/community/moderation';
import { PersonViews } from '../src/community/person-views';
import { PostPublisher } from '../src/community/post-publisher';
import { BlockPersonUseCase } from '../src/community/use-cases/block-person.use-case';
import { GetPersonUseCase } from '../src/community/use-cases/get-person.use-case';
import { GetPostUseCase } from '../src/community/use-cases/get-post.use-case';
import { LikePostUseCase } from '../src/community/use-cases/like-post.use-case';
import { LikeReplyUseCase } from '../src/community/use-cases/like-reply.use-case';
import { ListMentorsUseCase } from '../src/community/use-cases/list-mentors.use-case';
import { ListPostsUseCase } from '../src/community/use-cases/list-posts.use-case';
import { PublishPostUseCase } from '../src/community/use-cases/publish-post.use-case';
import { ReplyToPostUseCase } from '../src/community/use-cases/reply-to-post.use-case';
import { ReportContentUseCase } from '../src/community/use-cases/report-content.use-case';
import { defaultPrivacy } from '../src/profile/domain/privacy';
import type { PrivacySettings } from '../src/profile/interfaces/profile.repository';
import { StudyDays, XpLedger } from '../src/progress';
import { FakeBlockRepository } from './fakes/block-repository';
import { FakeMentorDirectoryRepository } from './fakes/mentor-directory-repository';
import { FakePersonStickerRepository } from './fakes/person-sticker-repository';
import { FakePostRepository } from './fakes/post-repository';
import { FakeReplyRepository } from './fakes/reply-repository';
import { FakeReportRepository } from './fakes/report-repository';
import { FakeStudyActivityRepository } from './fakes/study-activity-repository';
import { FakeXpEventRepository } from './fakes/xp-event-repository';
import { mentorshipKit } from './mentorship-setup';
import { moderationKit } from './moderation-setup';

export function communityKit() {
  const mentorship = mentorshipKit();
  const cases = moderationKit();
  const { notifications } = mentorship;
  const posts = new FakePostRepository();
  const replies = new FakeReplyRepository();
  const blocks = new FakeBlockRepository();
  const reports = new FakeReportRepository();
  const moderation = new Moderation(blocks, reports);
  const directory = new FakeMentorDirectoryRepository();
  const xpEvents = new FakeXpEventRepository();
  const ledger = new XpLedger(xpEvents);
  const studyActivities = new FakeStudyActivityRepository();
  const studyDays = new StudyDays(studyActivities, ledger);
  const authors = new Authors(mentorship.publicProfiles, mentorship.mentors);
  const publisher = new PostPublisher(posts, mentorship.content);
  const { database, clock } = mentorship;
  const mentorViews = new MentorViews(
    mentorship.mentors,
    mentorship.publicProfiles,
    mentorship.profiles,
    moderation,
    ledger,
    studyDays,
    directory,
    replies,
  );
  const personStickers = new FakePersonStickerRepository();
  const personViews = new PersonViews(
    mentorship.publicProfiles,
    mentorship.profiles,
    ledger,
    studyDays,
    personStickers,
  );
  const { notifier } = notifications;

  function addPerson(
    id: string,
    name: string,
    careerId: string | null = 'eixo-prova',
    privacy: Partial<PrivacySettings> = {},
    avatarKey: string | null = null,
  ): void {
    mentorship.identityRepository.people.set(id, {
      id,
      name,
      careerId,
      avatarKey,
      privacy: { ...defaultPrivacy, ...privacy },
    });
  }

  async function verifyMentor(userId: string): Promise<void> {
    await mentorship.mentorships.submitApplication(null, {
      userId,
      id: newId(),
      jobTitle: 'Dev',
      reason: 'x',
      linkedinUrl: 'linkedin.com/in/dev',
      submittedAt: clock.now(),
    });
    await mentorship.mentorships.transition(null, {
      userId,
      expectedVersion: 1,
      expectedStatus: 'pending',
      status: 'verified',
      decidedAt: clock.now(),
    });
  }

  return {
    ...mentorship,
    notifications,
    posts,
    replies,
    blocks,
    reports,
    cases,
    moderation,
    directory,
    ledger,
    studyActivities,
    studyDays,
    mentorViews,
    personStickers,
    personViews,
    authors,
    publisher,
    notifier,
    addPerson,
    verifyMentor,
    listPosts: new ListPostsUseCase(database, posts, replies, authors, moderation),
    publishPost: new PublishPostUseCase(database, clock, publisher, posts, authors),
    getPost: new GetPostUseCase(database, posts, replies, authors, moderation),
    likePost: new LikePostUseCase(database, posts, moderation),
    replyToPost: new ReplyToPostUseCase(
      database,
      clock,
      posts,
      replies,
      authors,
      notifier,
      moderation,
    ),
    likeReply: new LikeReplyUseCase(database, posts, replies, moderation),
    listMentors: new ListMentorsUseCase(database, clock, mentorViews),
    getPerson: new GetPersonUseCase(
      database,
      clock,
      mentorship.publicProfiles,
      mentorViews,
      moderation,
      personViews,
    ),
    reportContent: new ReportContentUseCase(database, clock, reports, cases.moderation),
    blockPerson: new BlockPersonUseCase(database, clock, blocks, mentorship.publicProfiles),
  };
}
