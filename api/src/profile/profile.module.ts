import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { ENV } from '../config/env';
import { ProgressModule } from '../progress';
import { StorageModule } from '../storage';
import { TrailModule } from '../trail';
import { Avatars } from './avatars';
import { ProfileController } from './controllers/profile.controller';
import { CONNECTION_PROVIDER } from './interfaces/connection-provider';
import { GITHUB_FETCHER } from './interfaces/github-fetcher';
import { PROFILE_REPOSITORY } from './interfaces/profile.repository';
import { PUBLIC_IDENTITY_REPOSITORY } from './interfaces/public-identity.repository';
import { Profiles } from './profiles';
import { PublicProfiles } from './public-profiles';
import { PrismaProfileRepository } from './repositories/prisma-profile.repository';
import { PrismaPublicIdentityRepository } from './repositories/prisma-public-identity.repository';
import { createConnectionProvider } from './services/connection-providers';
import { ConnectProviderUseCase } from './use-cases/connect-provider.use-case';
import { DisconnectProviderUseCase } from './use-cases/disconnect-provider.use-case';
import { GetProfileUseCase } from './use-cases/get-profile.use-case';
import { RemoveAvatarUseCase } from './use-cases/remove-avatar.use-case';
import { SetAvatarUseCase } from './use-cases/set-avatar.use-case';
import { UpdateAboutUseCase } from './use-cases/update-about.use-case';
import { UpdatePrivacyUseCase } from './use-cases/update-privacy.use-case';

@Module({
  imports: [AuthModule, TrailModule, ProgressModule, StorageModule],
  controllers: [ProfileController],
  providers: [
    { provide: PROFILE_REPOSITORY, useClass: PrismaProfileRepository },
    { provide: PUBLIC_IDENTITY_REPOSITORY, useClass: PrismaPublicIdentityRepository },
    { provide: GITHUB_FETCHER, useValue: (url: string, init: RequestInit) => fetch(url, init) },
    {
      provide: CONNECTION_PROVIDER,
      inject: [ENV, GITHUB_FETCHER],
      useFactory: createConnectionProvider,
    },
    { provide: CLOCK, useValue: systemClock },
    Profiles,
    PublicProfiles,
    Avatars,
    GetProfileUseCase,
    UpdatePrivacyUseCase,
    UpdateAboutUseCase,
    ConnectProviderUseCase,
    DisconnectProviderUseCase,
    SetAvatarUseCase,
    RemoveAvatarUseCase,
  ],
  exports: [Profiles, PublicProfiles, Avatars],
})
export class ProfileModule {}
