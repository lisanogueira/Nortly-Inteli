import { MeteredAiUsageFacts } from '../album/ai-usage-facts';
import { AlbumBuilder } from '../album/album-builder';
import { LiveCommunityFacts } from '../album/community-facts';
import { PrismaStickerUnlockRepository } from '../album/repositories/prisma-sticker-unlock.repository';
import { ShareStickerUseCase } from '../album/use-cases/share-sticker.use-case';
import { AuditTrail } from '../audit/audit-trail';
import { PrismaAuditRepository } from '../audit/repositories/prisma-audit.repository';
import { PlanUsage } from '../billing/plan-usage';
import { PrismaAiUsageRepository } from '../billing/repositories/prisma-ai-usage.repository';
import { PrismaSubscriptionRepository } from '../billing/repositories/prisma-subscription.repository';
import { Authors } from '../community/authors';
import { Moderation } from '../community/moderation';
import { PostPublisher } from '../community/post-publisher';
import { PrismaBlockRepository } from '../community/repositories/prisma-block.repository';
import { PrismaPostRepository } from '../community/repositories/prisma-post.repository';
import { PrismaReplyRepository } from '../community/repositories/prisma-reply.repository';
import { PrismaReportRepository } from '../community/repositories/prisma-report.repository';
import { BlockPersonUseCase } from '../community/use-cases/block-person.use-case';
import { LikePostUseCase } from '../community/use-cases/like-post.use-case';
import { PublishPostUseCase } from '../community/use-cases/publish-post.use-case';
import { ReplyToPostUseCase } from '../community/use-cases/reply-to-post.use-case';
import { MentorTrailDecisions } from '../mentorship/mentor-trail-decisions';
import { Mentors } from '../mentorship/mentors';
import { MentorshipDecisions } from '../mentorship/mentorship-decisions';
import { MentorshipStates } from '../mentorship/mentorship-states';
import { PrismaMentorTrailDecisionRepository } from '../mentorship/repositories/prisma-mentor-trail-decision.repository';
import { PrismaMentorTrailRepository } from '../mentorship/repositories/prisma-mentor-trail.repository';
import { PrismaMentorshipDecisionRepository } from '../mentorship/repositories/prisma-mentorship-decision.repository';
import { PrismaMentorshipRepository } from '../mentorship/repositories/prisma-mentorship.repository';
import { ApplyMentorshipUseCase } from '../mentorship/use-cases/apply-mentorship.use-case';
import { SubmitMentorTrailUseCase } from '../mentorship/use-cases/submit-mentor-trail.use-case';
import { Notifier } from '../notifications/notifier';
import { PrismaNotificationPreferencesRepository } from '../notifications/repositories/prisma-notification-preferences.repository';
import { PrismaNotificationRepository } from '../notifications/repositories/prisma-notification.repository';
import { Avatars } from '../profile/avatars';
import { Profiles } from '../profile/profiles';
import { PublicProfiles } from '../profile/public-profiles';
import { PrismaProfileRepository } from '../profile/repositories/prisma-profile.repository';
import { PrismaPublicIdentityRepository } from '../profile/repositories/prisma-public-identity.repository';
import { FakeConnectionProvider } from '../profile/services/fake-connection-provider';
import { UpdateAboutUseCase } from '../profile/use-cases/update-about.use-case';
import { StudyDays, XpLedger } from '../progress';
import { PrismaStudyActivityRepository } from '../progress/repositories/prisma-study-activity.repository';
import { PrismaXpEventRepository } from '../progress/repositories/prisma-xp-event.repository';
import { PrismaRoomPresenceRepository } from '../rooms/repositories/prisma-room-presence.repository';
import { PrismaRoomReminderRepository } from '../rooms/repositories/prisma-room-reminder.repository';
import { PrismaRoomRepository } from '../rooms/repositories/prisma-room.repository';
import { RoomAccess } from '../rooms/room-access';
import { RoomFacts } from '../rooms/room-facts';
import { RoomViews } from '../rooms/room-views';
import { CreateRoomUseCase } from '../rooms/use-cases/create-room.use-case';
import { JoinRoomUseCase } from '../rooms/use-cases/join-room.use-case';
import { LeaveRoomUseCase } from '../rooms/use-cases/leave-room.use-case';
import { RecordRoomMinutesUseCase } from '../rooms/use-cases/record-room-minutes.use-case';
import { ToggleRoomReminderUseCase } from '../rooms/use-cases/toggle-room-reminder.use-case';
import { FeatureFlags } from '../settings/feature-flags';
import { PrismaFeatureFlagRepository } from '../settings/repositories/prisma-feature-flag.repository';
import { SimuladoFacts } from '../simulado';
import { PrismaSimuladoRepository } from '../simulado/repositories/prisma-simulado.repository';
import type { ObjectStorage } from '../storage';
import type { DatabaseService } from './database.service';
import type { SeedMentor } from './seed-mentors';
import type { SeedKit } from './seed-progress';
import type { Tx } from './tx';

export interface SeedCompetitor {
  id: string;
  name: string;
}

export interface SeedPeople {
  ana: string;
  mentors: SeedMentor[];
  competitors: SeedCompetitor[];
}

export interface SocialSeedKit {
  profiles: Profiles;
  mentorships: PrismaMentorshipRepository;
  decisions: MentorshipDecisions;
  trailDecisions: MentorTrailDecisions;
  applyMentorship: ApplyMentorshipUseCase;
  submitTrail: SubmitMentorTrailUseCase;
  updateAbout: UpdateAboutUseCase;
  publishPost: PublishPostUseCase;
  replyToPost: ReplyToPostUseCase;
  likePost: LikePostUseCase;
  blockPerson: BlockPersonUseCase;
  shareSticker: ShareStickerUseCase;
  createRoom: CreateRoomUseCase;
  joinRoom: JoinRoomUseCase;
  leaveRoom: LeaveRoomUseCase;
  remindRoom: ToggleRoomReminderUseCase;
  recordMinutes: RecordRoomMinutesUseCase;
}

const seedStorage: ObjectStorage = {
  put: (): Promise<void> => Promise.resolve(),
  remove: (): Promise<void> => Promise.resolve(),
  publicUrl: (key) => key,
};
const silentLogger = { warn: (): void => undefined };
const silentPushSender = { send: (): Promise<void> => Promise.resolve() };
const silentDecisionNotices = {
  notify: (): Promise<null> => Promise.resolve(null),
  deliver: (): Promise<void> => Promise.resolve(),
};

export function createSocialSeedKit(tx: Tx, kit: SeedKit): SocialSeedKit {
  const database: Pick<DatabaseService, 'transaction'> = { transaction: (fn) => fn(tx) };
  const { clock, trails, content, users } = kit;
  const profileRepository = new PrismaProfileRepository();
  const profiles = new Profiles(
    profileRepository,
    new FakeConnectionProvider({ NODE_ENV: 'development' }),
  );
  const avatars = new Avatars(profileRepository, seedStorage, silentLogger);
  const publicProfiles = new PublicProfiles(new PrismaPublicIdentityRepository(), avatars);
  const mentorships = new PrismaMentorshipRepository();
  const mentorTrails = new PrismaMentorTrailRepository();
  const mentors = new Mentors(mentorships, mentorTrails);
  const states = new MentorshipStates(
    clock,
    mentorships,
    profiles,
    new PrismaMentorshipDecisionRepository(),
  );
  const blocks = new PrismaBlockRepository();
  const moderation = new Moderation(blocks, new PrismaReportRepository());
  const authors = new Authors(publicProfiles, mentors);
  const posts = new PrismaPostRepository();
  const replies = new PrismaReplyRepository();
  const publisher = new PostPublisher(posts, content);
  const notifier = new Notifier(
    new PrismaNotificationRepository(),
    new PrismaNotificationPreferencesRepository(),
    silentPushSender,
    silentLogger,
  );
  const rooms = new PrismaRoomRepository();
  const presences = new PrismaRoomPresenceRepository();
  const reminders = new PrismaRoomReminderRepository();
  const access = new RoomAccess(rooms, moderation);
  const views = new RoomViews(authors, moderation, presences, reminders);
  const ledger = new XpLedger(new PrismaXpEventRepository());
  const studyDays = new StudyDays(new PrismaStudyActivityRepository(), ledger);
  const album = new AlbumBuilder(
    users,
    trails,
    studyDays,
    new PrismaStickerUnlockRepository(),
    new LiveCommunityFacts(new RoomFacts(rooms, presences, moderation), publisher),
    new MeteredAiUsageFacts(
      new PlanUsage(new PrismaSubscriptionRepository(), new PrismaAiUsageRepository()),
    ),
    new SimuladoFacts(new PrismaSimuladoRepository()),
  );
  return {
    profiles,
    mentorships,
    decisions: new MentorshipDecisions(
      mentorships,
      mentorTrails,
      new PrismaMentorshipDecisionRepository(),
      new AuditTrail(new PrismaAuditRepository()),
      silentDecisionNotices,
    ),
    trailDecisions: new MentorTrailDecisions(
      mentorTrails,
      new PrismaMentorTrailDecisionRepository(),
      new AuditTrail(new PrismaAuditRepository()),
      silentDecisionNotices,
    ),
    applyMentorship: new ApplyMentorshipUseCase(database, clock, mentorships, profiles, states),
    submitTrail: new SubmitMentorTrailUseCase(database, clock, mentorships, mentorTrails, content),
    updateAbout: new UpdateAboutUseCase(database, trails, profileRepository),
    publishPost: new PublishPostUseCase(database, clock, publisher, posts, authors),
    replyToPost: new ReplyToPostUseCase(
      database,
      clock,
      posts,
      replies,
      authors,
      notifier,
      moderation,
    ),
    likePost: new LikePostUseCase(database, posts, moderation),
    blockPerson: new BlockPersonUseCase(database, clock, blocks, publicProfiles),
    shareSticker: new ShareStickerUseCase(database, clock, album, publisher),
    createRoom: new CreateRoomUseCase(
      database,
      clock,
      rooms,
      reminders,
      content,
      views,
      new FeatureFlags(new PrismaFeatureFlagRepository()),
    ),
    joinRoom: new JoinRoomUseCase(database, clock, access, presences, views),
    leaveRoom: new LeaveRoomUseCase(database, presences),
    remindRoom: new ToggleRoomReminderUseCase(database, clock, access, reminders),
    recordMinutes: new RecordRoomMinutesUseCase(database, clock, rooms, presences, studyDays),
  };
}
