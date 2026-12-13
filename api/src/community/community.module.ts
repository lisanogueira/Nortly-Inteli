import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { ContentModule } from '../content';
import { MentorshipModule } from '../mentorship';
import { ModerationModule } from '../moderation';
import { NotificationsModule } from '../notifications';
import { ProfileModule } from '../profile';
import { ProgressModule } from '../progress';
import { Authors } from './authors';
import { CommunityEraser } from './community-eraser';
import { ContentRemoval } from './content-removal';
import { ModerationController } from './controllers/moderation.controller';
import { PeopleController } from './controllers/people.controller';
import { PostsController } from './controllers/posts.controller';
import { BLOCK_REPOSITORY } from './interfaces/block.repository';
import { CONTENT_REMOVAL_REPOSITORY } from './interfaces/content-removal.repository';
import { MENTOR_DIRECTORY_REPOSITORY } from './interfaces/mentor-directory.repository';
import { PERSON_STICKER_REPOSITORY } from './interfaces/person-sticker.repository';
import { POST_REPOSITORY } from './interfaces/post.repository';
import { REPLY_REPOSITORY } from './interfaces/reply.repository';
import { REPORT_REPOSITORY } from './interfaces/report.repository';
import { MentorViews } from './mentor-views';
import { Moderation } from './moderation';
import { PersonViews } from './person-views';
import { PostPublisher } from './post-publisher';
import { PrismaBlockRepository } from './repositories/prisma-block.repository';
import { PrismaContentRemovalRepository } from './repositories/prisma-content-removal.repository';
import { PrismaMentorDirectoryRepository } from './repositories/prisma-mentor-directory.repository';
import { PrismaPersonStickerRepository } from './repositories/prisma-person-sticker.repository';
import { PrismaPostRepository } from './repositories/prisma-post.repository';
import { PrismaReplyRepository } from './repositories/prisma-reply.repository';
import { PrismaReportRepository } from './repositories/prisma-report.repository';
import { BlockPersonUseCase } from './use-cases/block-person.use-case';
import { GetPersonUseCase } from './use-cases/get-person.use-case';
import { GetPostUseCase } from './use-cases/get-post.use-case';
import { LikePostUseCase } from './use-cases/like-post.use-case';
import { LikeReplyUseCase } from './use-cases/like-reply.use-case';
import { ListMentorsUseCase } from './use-cases/list-mentors.use-case';
import { ListPostsUseCase } from './use-cases/list-posts.use-case';
import { PublishPostUseCase } from './use-cases/publish-post.use-case';
import { ReplyToPostUseCase } from './use-cases/reply-to-post.use-case';
import { ReportContentUseCase } from './use-cases/report-content.use-case';

@Module({
  imports: [
    AuthModule,
    ProfileModule,
    MentorshipModule,
    NotificationsModule,
    ContentModule,
    ProgressModule,
    ModerationModule,
  ],
  controllers: [PostsController, ModerationController, PeopleController],
  providers: [
    { provide: POST_REPOSITORY, useClass: PrismaPostRepository },
    { provide: REPLY_REPOSITORY, useClass: PrismaReplyRepository },
    { provide: REPORT_REPOSITORY, useClass: PrismaReportRepository },
    { provide: BLOCK_REPOSITORY, useClass: PrismaBlockRepository },
    { provide: CONTENT_REMOVAL_REPOSITORY, useClass: PrismaContentRemovalRepository },
    { provide: MENTOR_DIRECTORY_REPOSITORY, useClass: PrismaMentorDirectoryRepository },
    { provide: PERSON_STICKER_REPOSITORY, useClass: PrismaPersonStickerRepository },
    { provide: CLOCK, useValue: systemClock },
    Authors,
    MentorViews,
    PersonViews,
    Moderation,
    CommunityEraser,
    ContentRemoval,
    PostPublisher,
    ListPostsUseCase,
    PublishPostUseCase,
    GetPostUseCase,
    LikePostUseCase,
    ReplyToPostUseCase,
    LikeReplyUseCase,
    ReportContentUseCase,
    BlockPersonUseCase,
    ListMentorsUseCase,
    GetPersonUseCase,
  ],
  exports: [Authors, PostPublisher, Moderation, CommunityEraser, ContentRemoval],
})
export class CommunityModule {}
