import { Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ClsModule } from 'nestjs-cls';
import { LoggerModule } from 'nestjs-pino';
import { AccountModule } from './account';
import { AdminModule } from './admin';
import { AiToolsModule } from './ai-tools';
import { AlbumModule } from './album';
import { AuditModule } from './audit';
import { AuthGuard, AuthModule, RolesGuard } from './auth';
import { BillingModule } from './billing';
import { CommunityModule } from './community';
import { ENV, type Env } from './config/env';
import { EnvModule } from './config/env.module';
import { ContentModule } from './content';
import { DatabaseModule } from './database/database.module';
import { DatabaseService } from './database/database.service';
import { HealthModule } from './health';
import { JobsModule } from './jobs';
import { createPinoHttpOptions } from './logger-options';
import { MailModule } from './mail';
import { MentorshipModule } from './mentorship';
import { NotificationsModule } from './notifications';
import { OnboardingModule } from './onboarding';
import { ProfileModule } from './profile';
import { ProgressModule } from './progress';
import { ProjectLabModule } from './project-lab';
import { RankingModule } from './ranking';
import { RoomsModule } from './rooms';
import { SettingsModule } from './settings';
import { ShellModule } from './shell';
import { SimuladoModule } from './simulado';
import { StaffGuard, StaffModule } from './staff';
import { StorageModule } from './storage';
import { TrailModule } from './trail';
import { WritingLabModule } from './writing-lab';

@Module({
  imports: [
    EnvModule,
    ClsModule.forRoot({ global: true, middleware: { mount: true } }),
    LoggerModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({ pinoHttp: createPinoHttpOptions(env) }),
    }),
    DatabaseModule,
    HealthModule,
    MailModule,
    AuditModule,
    StaffModule,
    StorageModule,
    BillingModule,
    AiToolsModule,
    WritingLabModule,
    ProjectLabModule,
    SimuladoModule,
    AuthModule,
    ContentModule,
    ProgressModule,
    TrailModule,
    OnboardingModule,
    RankingModule,
    AlbumModule,
    ProfileModule,
    MentorshipModule,
    AdminModule,
    SettingsModule,
    NotificationsModule,
    CommunityModule,
    AccountModule,
    RoomsModule,
    ShellModule,
    JobsModule,
  ],
  providers: [
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
    { provide: APP_GUARD, useExisting: StaffGuard },
  ],
})
export class AppModule implements OnApplicationShutdown {
  constructor(@Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'end'>) {}

  async onApplicationShutdown(): Promise<void> {
    await this.database.end();
  }
}
