import { Module } from '@nestjs/common';
import { BillingModule, PlanTiers } from '../billing';
import { CLOCK, systemClock } from '../common/clock';
import { MailModule } from '../mail';
import { AccessCache } from './access-cache';
import { AccountAccess } from './account-access';
import { AccountCloser } from './account-closer';
import { AccountStatus } from './account-status';
import { AuthController } from './controllers/auth.controller';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { ACCESS_STATE_STORE } from './interfaces/access-state-store';
import { ACCOUNT_SANCTION_REPOSITORY } from './interfaces/account-sanction.repository';
import { OAUTH_AUTHORIZATION_PROVIDER } from './interfaces/oauth-authorization';
import { OAUTH_IDENTITY_REPOSITORY } from './interfaces/oauth-identity.repository';
import { PASSWORD_HASHER } from './interfaces/password-hasher';
import { PASSWORD_RESET_TOKEN_REPOSITORY } from './interfaces/password-reset-token.repository';
import { PLAN_TIER_READER } from './interfaces/plan-tier-reader';
import { REFRESH_TOKEN_REPOSITORY } from './interfaces/refresh-token.repository';
import { TOKEN_SIGNER } from './interfaces/token-signer';
import { USER_DIRECTORY_REPOSITORY } from './interfaces/user-directory.repository';
import { USER_REPOSITORY } from './interfaces/user.repository';
import { LoginThrottle } from './login-throttle';
import { OAuthAccounts } from './oauth-accounts';
import { PrismaAccountSanctionRepository } from './repositories/prisma-account-sanction.repository';
import { PrismaOAuthIdentityRepository } from './repositories/prisma-oauth-identity.repository';
import { PrismaPasswordResetTokenRepository } from './repositories/prisma-password-reset-token.repository';
import { PrismaRefreshTokenRepository } from './repositories/prisma-refresh-token.repository';
import { PrismaUserDirectoryRepository } from './repositories/prisma-user-directory.repository';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { Argon2PasswordHasher } from './services/argon2-password-hasher';
import { JoseTokenSigner } from './services/jose-token-signer';
import { MemoryAccessStateStore } from './services/memory-access-state-store';
import { OAuthAuthorization } from './services/oauth-authorization';
import { SessionIssuer } from './session-issuer';
import { GetCurrentUserUseCase } from './use-cases/get-current-user.use-case';
import { LoginUseCase } from './use-cases/login.use-case';
import { LogoutUseCase } from './use-cases/logout.use-case';
import { OAuthAuthorizationUseCase } from './use-cases/oauth-authorization.use-case';
import { OAuthLoginUseCase } from './use-cases/oauth-login.use-case';
import { PurgeRefreshTokensUseCase } from './use-cases/purge-refresh-tokens.use-case';
import { RefreshSessionUseCase } from './use-cases/refresh-session.use-case';
import { RequestPasswordResetUseCase } from './use-cases/request-password-reset.use-case';
import { ResetPasswordUseCase } from './use-cases/reset-password.use-case';
import { UserDirectory } from './user-directory';

@Module({
  imports: [MailModule, BillingModule],
  controllers: [AuthController],
  providers: [
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: REFRESH_TOKEN_REPOSITORY, useClass: PrismaRefreshTokenRepository },
    { provide: ACCOUNT_SANCTION_REPOSITORY, useClass: PrismaAccountSanctionRepository },
    { provide: USER_DIRECTORY_REPOSITORY, useClass: PrismaUserDirectoryRepository },
    { provide: ACCESS_STATE_STORE, useClass: MemoryAccessStateStore },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: TOKEN_SIGNER, useClass: JoseTokenSigner },
    { provide: OAUTH_AUTHORIZATION_PROVIDER, useClass: OAuthAuthorization },
    { provide: OAUTH_IDENTITY_REPOSITORY, useClass: PrismaOAuthIdentityRepository },
    { provide: PASSWORD_RESET_TOKEN_REPOSITORY, useClass: PrismaPasswordResetTokenRepository },
    { provide: PLAN_TIER_READER, useExisting: PlanTiers },
    { provide: CLOCK, useValue: systemClock },
    SessionIssuer,
    LoginThrottle,
    OAuthAccounts,
    AccountCloser,
    AccountAccess,
    UserDirectory,
    AccountStatus,
    AccessCache,
    AuthGuard,
    RolesGuard,
    LoginUseCase,
    GetCurrentUserUseCase,
    LogoutUseCase,
    RefreshSessionUseCase,
    OAuthLoginUseCase,
    OAuthAuthorizationUseCase,
    RequestPasswordResetUseCase,
    ResetPasswordUseCase,
    PurgeRefreshTokensUseCase,
  ],
  exports: [
    AuthGuard,
    RolesGuard,
    SessionIssuer,
    USER_REPOSITORY,
    PASSWORD_HASHER,
    PLAN_TIER_READER,
    OAUTH_AUTHORIZATION_PROVIDER,
    OAuthAccounts,
    OAuthLoginUseCase,
    AccountCloser,
    AccountAccess,
    AccessCache,
    UserDirectory,
    RequestPasswordResetUseCase,
    PurgeRefreshTokensUseCase,
  ],
})
export class AuthModule {}
