import { Module } from '@nestjs/common';
import { AiToolsModule, SavedAiResults } from '../ai-tools';
import { AuthModule } from '../auth';
import { BillingModule } from '../billing';
import { CLOCK, systemClock } from '../common/clock';
import { CommunityModule } from '../community';
import { ModerationModule } from '../moderation';
import { NotificationsModule } from '../notifications';
import { ProfileModule } from '../profile';
import { RoomsModule } from '../rooms';
import { AccountClosure } from './account-closure';
import { AccountOverview } from './account-overview';
import { AccountController } from './controllers/account.controller';
import { SAVED_RESULTS_READER } from './interfaces/saved-results-reader';
import { ClearSavedResultsUseCase } from './use-cases/clear-saved-results.use-case';
import { DeleteAccountUseCase } from './use-cases/delete-account.use-case';
import { GetAccountUseCase } from './use-cases/get-account.use-case';
import { PurgeClosedAccountsUseCase } from './use-cases/purge-closed-accounts.use-case';
import { SendPasswordResetUseCase } from './use-cases/send-password-reset.use-case';
import { UnblockPersonUseCase } from './use-cases/unblock-person.use-case';

@Module({
  imports: [
    AuthModule,
    ProfileModule,
    CommunityModule,
    RoomsModule,
    NotificationsModule,
    AiToolsModule,
    BillingModule,
    ModerationModule,
  ],
  controllers: [AccountController],
  providers: [
    { provide: SAVED_RESULTS_READER, useExisting: SavedAiResults },
    { provide: CLOCK, useValue: systemClock },
    AccountOverview,
    AccountClosure,
    GetAccountUseCase,
    UnblockPersonUseCase,
    ClearSavedResultsUseCase,
    SendPasswordResetUseCase,
    DeleteAccountUseCase,
    PurgeClosedAccountsUseCase,
  ],
  exports: [PurgeClosedAccountsUseCase, AccountClosure],
})
export class AccountModule {}
