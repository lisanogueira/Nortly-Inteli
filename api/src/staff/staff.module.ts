import { Module } from '@nestjs/common';
import { AuditModule } from '../audit';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { MailModule } from '../mail';
import { AdminAuthController } from './controllers/admin-auth.controller';
import { StaffGuard } from './guards/staff.guard';
import { SECRET_CIPHER } from './interfaces/secret-cipher';
import { STAFF_INVITE_REPOSITORY } from './interfaces/staff-invite.repository';
import { STAFF_MEMBER_REPOSITORY } from './interfaces/staff-member.repository';
import { STAFF_MFA_REPOSITORY } from './interfaces/staff-mfa.repository';
import { STAFF_RECOVERY_CODE_REPOSITORY } from './interfaces/staff-recovery-code.repository';
import { STAFF_SESSION_REPOSITORY } from './interfaces/staff-session.repository';
import { PrismaStaffInviteRepository } from './repositories/prisma-staff-invite.repository';
import { PrismaStaffMemberRepository } from './repositories/prisma-staff-member.repository';
import { PrismaStaffMfaRepository } from './repositories/prisma-staff-mfa.repository';
import { PrismaStaffRecoveryCodeRepository } from './repositories/prisma-staff-recovery-code.repository';
import { PrismaStaffSessionRepository } from './repositories/prisma-staff-session.repository';
import { AesSecretCipher } from './services/aes-secret-cipher';
import { StaffAccess } from './staff-access';
import { StaffDirectory } from './staff-directory';
import { StaffInvites } from './staff-invites';
import { StaffSessions } from './staff-sessions';
import { AdminLogoutUseCase } from './use-cases/admin-logout.use-case';
import { AnswerMfaChallengeUseCase } from './use-cases/answer-mfa-challenge.use-case';
import { CompleteAdminOAuthUseCase } from './use-cases/complete-admin-oauth.use-case';
import { ConfirmMfaEnrollmentUseCase } from './use-cases/confirm-mfa-enrollment.use-case';
import { GetAdminSessionUseCase } from './use-cases/get-admin-session.use-case';
import { PurgeStaffSessionsUseCase } from './use-cases/purge-staff-sessions.use-case';
import { RecoverWithCodeUseCase } from './use-cases/recover-with-code.use-case';
import { RegenerateRecoveryCodesUseCase } from './use-cases/regenerate-recovery-codes.use-case';
import { StartAdminOAuthUseCase } from './use-cases/start-admin-oauth.use-case';
import { StartMfaEnrollmentUseCase } from './use-cases/start-mfa-enrollment.use-case';
import { StepUpUseCase } from './use-cases/step-up.use-case';

@Module({
  imports: [AuthModule, AuditModule, MailModule],
  controllers: [AdminAuthController],
  providers: [
    { provide: STAFF_MEMBER_REPOSITORY, useClass: PrismaStaffMemberRepository },
    { provide: STAFF_INVITE_REPOSITORY, useClass: PrismaStaffInviteRepository },
    { provide: STAFF_SESSION_REPOSITORY, useClass: PrismaStaffSessionRepository },
    { provide: STAFF_MFA_REPOSITORY, useClass: PrismaStaffMfaRepository },
    { provide: STAFF_RECOVERY_CODE_REPOSITORY, useClass: PrismaStaffRecoveryCodeRepository },
    { provide: SECRET_CIPHER, useClass: AesSecretCipher },
    { provide: CLOCK, useValue: systemClock },
    StaffSessions,
    StaffAccess,
    StaffInvites,
    StaffDirectory,
    StaffGuard,
    StartAdminOAuthUseCase,
    CompleteAdminOAuthUseCase,
    GetAdminSessionUseCase,
    AdminLogoutUseCase,
    StartMfaEnrollmentUseCase,
    ConfirmMfaEnrollmentUseCase,
    AnswerMfaChallengeUseCase,
    RecoverWithCodeUseCase,
    RegenerateRecoveryCodesUseCase,
    StepUpUseCase,
    PurgeStaffSessionsUseCase,
  ],
  exports: [
    STAFF_MEMBER_REPOSITORY,
    StaffInvites,
    StaffDirectory,
    StaffSessions,
    StaffGuard,
    PurgeStaffSessionsUseCase,
  ],
})
export class StaffModule {}
