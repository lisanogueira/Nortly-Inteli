import { Module } from '@nestjs/common';
import { AccountModule } from '../account';
import { AuditModule } from '../audit';
import { AuthModule } from '../auth';
import { BillingModule } from '../billing';
import { CLOCK, systemClock } from '../common/clock';
import { CommunityModule } from '../community';
import { ContentModule } from '../content';
import { MentorshipModule } from '../mentorship';
import { ModerationModule } from '../moderation';
import { ProgressModule } from '../progress';
import { SettingsModule } from '../settings';
import { StaffModule } from '../staff';
import { TrailModule } from '../trail';
import { CaseDetails } from './case-details';
import { CaseEffects } from './case-effects';
import { CatalogViews } from './catalog-views';
import { AdminAuditController } from './controllers/admin-audit.controller';
import { AdminCasesController } from './controllers/admin-cases.controller';
import { AdminCatalogController } from './controllers/admin-catalog.controller';
import { AdminMentorTrailsController } from './controllers/admin-mentor-trails.controller';
import { AdminMentorshipsController } from './controllers/admin-mentorships.controller';
import { AdminOverviewController } from './controllers/admin-overview.controller';
import { AdminSettingsController } from './controllers/admin-settings.controller';
import { AdminTeamController } from './controllers/admin-team.controller';
import { AdminUsersController } from './controllers/admin-users.controller';
import { AdminController } from './controllers/admin.controller';
import { MentorTrailDetails } from './mentor-trail-details';
import { MentorshipDetails } from './mentorship-details';
import { BanUserUseCase } from './use-cases/ban-user.use-case';
import { ChangeMemberRoleUseCase } from './use-cases/change-member-role.use-case';
import { ConvertMentorTrailUseCase } from './use-cases/convert-mentor-trail.use-case';
import { CreateCareerUseCase } from './use-cases/create-career.use-case';
import { CreateDraftUseCase } from './use-cases/create-draft.use-case';
import { CreateInviteUseCase } from './use-cases/create-invite.use-case';
import { CreateNoticeUseCase } from './use-cases/create-notice.use-case';
import { CreatePartnerUseCase } from './use-cases/create-partner.use-case';
import { DecideCaseUseCase } from './use-cases/decide-case.use-case';
import { DecideMentorTrailUseCase } from './use-cases/decide-mentor-trail.use-case';
import { DecideMentorshipUseCase } from './use-cases/decide-mentorship.use-case';
import { DeleteUserUseCase } from './use-cases/delete-user.use-case';
import { DiscardDraftUseCase } from './use-cases/discard-draft.use-case';
import { GetAdminUserUseCase } from './use-cases/get-admin-user.use-case';
import { GetCaseUseCase } from './use-cases/get-case.use-case';
import { GetCatalogCareerUseCase } from './use-cases/get-catalog-career.use-case';
import { GetDraftUseCase } from './use-cases/get-draft.use-case';
import { GetMentorTrailDetailUseCase } from './use-cases/get-mentor-trail.use-case';
import { GetMentorshipDetailUseCase } from './use-cases/get-mentorship.use-case';
import { GetOverviewUseCase } from './use-cases/get-overview.use-case';
import { GetSettingsUseCase } from './use-cases/get-settings.use-case';
import { GetTeamUseCase } from './use-cases/get-team.use-case';
import { ListAuditUseCase } from './use-cases/list-audit.use-case';
import { ListCasesUseCase } from './use-cases/list-cases.use-case';
import { ListCatalogCareersUseCase } from './use-cases/list-catalog-careers.use-case';
import { ListMentorTrailsUseCase } from './use-cases/list-mentor-trails.use-case';
import { ListMentorshipsUseCase } from './use-cases/list-mentorships.use-case';
import { ListReviewsUseCase } from './use-cases/list-reviews.use-case';
import { PreviewDraftUseCase } from './use-cases/preview-draft.use-case';
import { PublishDraftUseCase } from './use-cases/publish-draft.use-case';
import { PublishNoticeUseCase } from './use-cases/publish-notice.use-case';
import { ReactivateUserUseCase } from './use-cases/reactivate-user.use-case';
import { RepublishCareerUseCase } from './use-cases/republish-career.use-case';
import { ResendInviteUseCase } from './use-cases/resend-invite.use-case';
import { ResetMemberMfaUseCase } from './use-cases/reset-member-mfa.use-case';
import { RetireNoticeUseCase } from './use-cases/retire-notice.use-case';
import { RevokeInviteUseCase } from './use-cases/revoke-invite.use-case';
import { RevokeMemberUseCase } from './use-cases/revoke-member.use-case';
import { SaveDraftUseCase } from './use-cases/save-draft.use-case';
import { SearchUsersUseCase } from './use-cases/search-users.use-case';
import { SetFlagUseCase } from './use-cases/set-flag.use-case';
import { SuspendUserUseCase } from './use-cases/suspend-user.use-case';
import { UndoCaseDecisionUseCase } from './use-cases/undo-case-decision.use-case';
import { UndoMentorTrailDecisionUseCase } from './use-cases/undo-mentor-trail-decision.use-case';
import { UndoMentorshipDecisionUseCase } from './use-cases/undo-mentorship-decision.use-case';
import { UnpublishCareerUseCase } from './use-cases/unpublish-career.use-case';
import { UpdateNoticeUseCase } from './use-cases/update-notice.use-case';
import { UpdatePartnerUseCase } from './use-cases/update-partner.use-case';
import { UserDetails } from './user-details';

@Module({
  imports: [
    MentorshipModule,
    StaffModule,
    AuditModule,
    ContentModule,
    ModerationModule,
    AuthModule,
    CommunityModule,
    TrailModule,
    BillingModule,
    AccountModule,
    SettingsModule,
    ProgressModule,
  ],
  controllers: [
    AdminController,
    AdminMentorshipsController,
    AdminMentorTrailsController,
    AdminCatalogController,
    AdminAuditController,
    AdminCasesController,
    AdminUsersController,
    AdminSettingsController,
    AdminTeamController,
    AdminOverviewController,
  ],
  providers: [
    { provide: CLOCK, useValue: systemClock },
    ListReviewsUseCase,
    ListMentorshipsUseCase,
    MentorshipDetails,
    GetMentorshipDetailUseCase,
    UndoMentorshipDecisionUseCase,
    ListAuditUseCase,
    CatalogViews,
    ListCatalogCareersUseCase,
    GetCatalogCareerUseCase,
    CreateCareerUseCase,
    ConvertMentorTrailUseCase,
    CreateDraftUseCase,
    GetDraftUseCase,
    SaveDraftUseCase,
    PublishDraftUseCase,
    UnpublishCareerUseCase,
    RepublishCareerUseCase,
    PreviewDraftUseCase,
    DiscardDraftUseCase,
    ListMentorTrailsUseCase,
    MentorTrailDetails,
    GetMentorTrailDetailUseCase,
    DecideMentorshipUseCase,
    DecideMentorTrailUseCase,
    UndoMentorTrailDecisionUseCase,
    ListCasesUseCase,
    CaseDetails,
    CaseEffects,
    GetCaseUseCase,
    DecideCaseUseCase,
    UndoCaseDecisionUseCase,
    SearchUsersUseCase,
    UserDetails,
    GetAdminUserUseCase,
    SuspendUserUseCase,
    ReactivateUserUseCase,
    BanUserUseCase,
    DeleteUserUseCase,
    GetSettingsUseCase,
    SetFlagUseCase,
    CreatePartnerUseCase,
    UpdatePartnerUseCase,
    CreateNoticeUseCase,
    UpdateNoticeUseCase,
    PublishNoticeUseCase,
    RetireNoticeUseCase,
    CreateInviteUseCase,
    ResendInviteUseCase,
    RevokeInviteUseCase,
    ChangeMemberRoleUseCase,
    RevokeMemberUseCase,
    ResetMemberMfaUseCase,
    GetTeamUseCase,
    GetOverviewUseCase,
  ],
})
export class AdminModule {}
